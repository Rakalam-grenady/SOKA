import { randomUUID } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Team } from '@/lib/types/team';
import type { Match, MatchPhase, TournamentState } from '@/lib/types/tournament';
import { ConflictError, DatabaseError, ValidationError } from '@/lib/utils/errors';
import { getQualifiersOverview, type QualifiedTeam } from '@/lib/services/tournament-qualifiers.service';

export type BracketMatch = Match & {
  team_a: Team | null;
  team_b: Team | null;
};

export type BracketRound = {
  phase: MatchPhase;
  label: string;
  matches: BracketMatch[];
};

export type BracketOverview = {
  state: TournamentState | null;
  rounds: BracketRound[];
};

type MatchInsert = {
  id: string;
  phase: MatchPhase;
  team_a_id: string | null;
  team_b_id: string | null;
  statut: 'a_venir';
  ordre_match: number;
  leg: 1 | 2;
  slot: string;
  next_match_id: string | null;
  next_match_slot: 'A' | 'B' | null;
};

const roundLabels: Partial<Record<MatchPhase, string>> = {
  huitieme: '8e de finale',
  quart: 'Quarts de finale',
  demi: 'Demi-finales',
  finale: 'Finale',
};

const bracketPhaseOrder: MatchPhase[] = ['huitieme', 'quart', 'demi', 'finale'];

function getPhases(qualifiedTotal: number): MatchPhase[] {
  if (qualifiedTotal === 4) return ['demi', 'finale'];
  if (qualifiedTotal === 8) return ['quart', 'demi', 'finale'];
  if (qualifiedTotal === 16) return ['huitieme', 'quart', 'demi', 'finale'];

  throw new ValidationError('Format de phase finale non supporte.');
}

function getPhasePrefix(phase: MatchPhase) {
  if (phase === 'huitieme') return 'R16';
  if (phase === 'quart') return 'QF';
  if (phase === 'demi') return 'SF';
  return 'F';
}

function sortQualifiedTeams(a: QualifiedTeam, b: QualifiedTeam) {
  if (a.poolRank !== b.poolRank) return a.poolRank - b.poolRank;
  if (a.pool.position !== b.pool.position) return a.pool.position - b.pool.position;
  return a.team.nom.localeCompare(b.team.nom);
}

function sortLowerSeeds(a: QualifiedTeam, b: QualifiedTeam) {
  if (a.poolRank !== b.poolRank) return b.poolRank - a.poolRank;
  if (a.source !== b.source) return a.source.localeCompare(b.source);
  if (a.pool.position !== b.pool.position) return a.pool.position - b.pool.position;
  return a.team.nom.localeCompare(b.team.nom);
}

function takeCompatibleOpponent(
  seed: QualifiedTeam,
  candidates: QualifiedTeam[],
  allowSamePool = false
) {
  const index = candidates.findIndex(
    (candidate) => allowSamePool || candidate.pool.id !== seed.pool.id
  );

  if (index === -1) {
    return null;
  }

  const [opponent] = candidates.splice(index, 1);
  return opponent;
}

function pairRemainingSeeds(teams: QualifiedTeam[]) {
  const pairs: Array<[QualifiedTeam, QualifiedTeam]> = [];
  const remaining = [...teams].sort(sortQualifiedTeams);

  while (remaining.length > 1) {
    const seed = remaining.shift();

    if (!seed) {
      break;
    }

    const opponent =
      takeCompatibleOpponent(seed, remaining) ?? takeCompatibleOpponent(seed, remaining, true);

    if (!opponent) {
      break;
    }

    pairs.push([seed, opponent]);
  }

  return pairs;
}

function buildFirstRoundPairs(qualifiedTeams: QualifiedTeam[]) {
  const pairs: Array<[QualifiedTeam, QualifiedTeam]> = [];
  const poolWinners = qualifiedTeams
    .filter((candidate) => candidate.poolRank === 1)
    .sort(sortQualifiedTeams);
  const lowerSeeds = qualifiedTeams
    .filter((candidate) => candidate.poolRank !== 1)
    .sort(sortLowerSeeds);
  const unpairedWinners: QualifiedTeam[] = [];

  for (const winner of poolWinners) {
    const opponent =
      takeCompatibleOpponent(winner, lowerSeeds) ??
      takeCompatibleOpponent(winner, lowerSeeds, true);

    if (opponent) {
      pairs.push([winner, opponent]);
    } else {
      unpairedWinners.push(winner);
    }
  }

  return [
    ...pairs,
    ...pairRemainingSeeds([...unpairedWinners, ...lowerSeeds]),
  ];
}

function shuffleItems<T>(items: T[]) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function pairRandomSeeds(teams: QualifiedTeam[]) {
  const pairs: Array<[QualifiedTeam, QualifiedTeam]> = [];
  const remaining = shuffleItems(teams);

  while (remaining.length > 1) {
    const seed = remaining.shift();

    if (!seed) {
      break;
    }

    const opponent =
      takeCompatibleOpponent(seed, remaining) ?? takeCompatibleOpponent(seed, remaining, true);

    if (!opponent) {
      break;
    }

    pairs.push([seed, opponent]);
  }

  return pairs;
}

function buildRandomizedFirstRoundPairs(qualifiedTeams: QualifiedTeam[]) {
  const pairs: Array<[QualifiedTeam, QualifiedTeam]> = [];
  const poolWinners = shuffleItems(qualifiedTeams.filter((candidate) => candidate.poolRank === 1));
  const lowerSeeds = shuffleItems(qualifiedTeams.filter((candidate) => candidate.poolRank !== 1));
  const unpairedWinners: QualifiedTeam[] = [];

  for (const winner of poolWinners) {
    const opponent =
      takeCompatibleOpponent(winner, lowerSeeds) ??
      takeCompatibleOpponent(winner, lowerSeeds, true);

    if (opponent) {
      pairs.push([winner, opponent]);
    } else {
      unpairedWinners.push(winner);
    }
  }

  return [
    ...pairs,
    ...pairRandomSeeds([...unpairedWinners, ...lowerSeeds]),
  ];
}

function getPairsSignature(pairs: Array<[QualifiedTeam, QualifiedTeam]>) {
  return pairs
    .map(([teamA, teamB]) => [teamA.team.id, teamB.team.id].sort().join('-'))
    .join('|');
}

async function getState(supabase: SupabaseClient): Promise<TournamentState | null> {
  const { data, error } = await supabase
    .from('tournament_state')
    .select('*')
    .eq('singleton_key', true)
    .maybeSingle();

  if (error) {
    throw new DatabaseError(`Failed to fetch tournament state: ${error.message}`);
  }

  return data;
}

export async function getBracketOverview(supabase: SupabaseClient): Promise<BracketOverview> {
  const [state, matchesResult] = await Promise.all([
    getState(supabase),
    supabase
      .from('matches')
      .select('*, team_a:teams!matches_team_a_id_fkey(*), team_b:teams!matches_team_b_id_fkey(*)')
      .neq('phase', 'poule')
      .order('ordre_match', { ascending: true }),
  ]);

  if (matchesResult.error) {
    throw new DatabaseError(`Failed to fetch bracket matches: ${matchesResult.error.message}`);
  }

  const matches = (matchesResult.data ?? []) as BracketMatch[];

  return {
    state,
    rounds: bracketPhaseOrder
      .map((phase) => ({
        phase,
        label: roundLabels[phase] ?? phase,
        matches: matches.filter((match) => match.phase === phase),
      }))
      .filter((round) => round.matches.length > 0),
  };
}

export async function generateBracket(
  supabase: SupabaseClient,
  roundTrip: boolean
): Promise<void> {
  const [state, qualifiersOverview] = await Promise.all([
    getState(supabase),
    getQualifiersOverview(supabase),
  ]);

  if (!state?.group_stage_finished) {
    throw new ConflictError('La phase de poule doit etre terminee avant de generer l arbre.');
  }

  if (state.knockout_generated) {
    throw new ConflictError('L arbre final est deja genere.');
  }

  const selectedFormat = qualifiersOverview.selectedFormat;

  if (!selectedFormat) {
    throw new ValidationError('Aucun format selectionne.');
  }

  if (qualifiersOverview.qualifiedTeams.length !== selectedFormat.qualified_total) {
    throw new ValidationError('Le nombre de qualifies ne correspond pas au format valide.');
  }

  const { count, error: existingError } = await supabase
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .neq('phase', 'poule');

  if (existingError) {
    throw new DatabaseError(`Failed to count bracket matches: ${existingError.message}`);
  }

  if ((count ?? 0) > 0) {
    throw new ConflictError('Des matchs de phase finale existent deja.');
  }

  const phases = getPhases(selectedFormat.qualified_total);
  const firstPhase = phases[0];
  const firstPairs = buildFirstRoundPairs(qualifiersOverview.qualifiedTeams);
  const rows: MatchInsert[] = [];
  let order = 1000;
  const phaseTieIds = new Map<string, { firstId: string; lastId: string }>();

  for (const [phaseIndex, phase] of phases.entries()) {
    const matchCount = selectedFormat.qualified_total / 2 ** (phaseIndex + 1);
    const isFinal = phase === 'finale';
    const legs: Array<1 | 2> = roundTrip && !isFinal ? [1, 2] : [1];

    for (let matchIndex = 0; matchIndex < matchCount; matchIndex += 1) {
      const slot = `${getPhasePrefix(phase)}${matchIndex + 1}`;
      const firstId = randomUUID();
      const secondId = legs.length === 2 ? randomUUID() : firstId;

      phaseTieIds.set(slot, { firstId, lastId: secondId });

      for (const leg of legs) {
        const id = leg === 1 ? firstId : secondId;
        const pair = phase === firstPhase ? firstPairs[matchIndex] : null;
        const shouldInvert = leg === 2;

        rows.push({
          id,
          phase,
          team_a_id: pair ? (shouldInvert ? pair[1].team.id : pair[0].team.id) : null,
          team_b_id: pair ? (shouldInvert ? pair[0].team.id : pair[1].team.id) : null,
          statut: 'a_venir',
          ordre_match: order,
          leg,
          slot,
          next_match_id: null,
          next_match_slot: null,
        });
        order += 1;
      }
    }
  }

  for (const [phaseIndex, phase] of phases.entries()) {
    const nextPhase = phases[phaseIndex + 1];

    if (!nextPhase) {
      continue;
    }

    const matchCount = selectedFormat.qualified_total / 2 ** (phaseIndex + 1);

    for (let matchIndex = 0; matchIndex < matchCount; matchIndex += 1) {
      const slot = `${getPhasePrefix(phase)}${matchIndex + 1}`;
      const nextSlot = `${getPhasePrefix(nextPhase)}${Math.floor(matchIndex / 2) + 1}`;
      const tieIds = phaseTieIds.get(slot);
      const nextTieIds = phaseTieIds.get(nextSlot);

      if (!tieIds || !nextTieIds) {
        continue;
      }

      const rowToAdvance = rows.find((row) => row.id === tieIds.lastId);

      if (rowToAdvance) {
        rowToAdvance.next_match_id = nextTieIds.firstId;
        rowToAdvance.next_match_slot = matchIndex % 2 === 0 ? 'A' : 'B';
      }
    }
  }

  const { error: insertError } = await supabase.from('matches').insert(rows);

  if (insertError) {
    throw new DatabaseError(`Failed to generate bracket: ${insertError.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .update({
      status: 'knockout',
      knockout_generated: true,
    })
    .eq('singleton_key', true);

  if (stateError) {
    throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
  }
}

export async function reorganizeBracketRound(
  supabase: SupabaseClient,
  phase: MatchPhase
): Promise<void> {
  if (!bracketPhaseOrder.includes(phase)) {
    throw new ValidationError('Tour de phase finale invalide.');
  }

  const [qualifiersOverview, matchesResult] = await Promise.all([
    getQualifiersOverview(supabase),
    supabase
      .from('matches')
      .select('id, phase, team_a_id, team_b_id, statut, leg, slot, next_match_id, next_match_slot')
      .neq('phase', 'poule')
      .order('ordre_match', { ascending: true }),
  ]);

  if (matchesResult.error) {
    throw new DatabaseError(`Failed to fetch bracket matches: ${matchesResult.error.message}`);
  }

  const matches = (matchesResult.data ?? []) as Match[];
  const selectedMatches = matches.filter((match) => match.phase === phase);

  if (selectedMatches.length === 0) {
    throw new ValidationError('Aucun match disponible pour ce tour.');
  }

  if (selectedMatches.some((match) => match.statut !== 'a_venir')) {
    throw new ConflictError('Impossible de reorganiser un tour deja commence.');
  }

  const phaseIndex = bracketPhaseOrder.indexOf(phase);
  const downstreamMatches = matches.filter(
    (match) => bracketPhaseOrder.indexOf(match.phase) > phaseIndex
  );

  if (downstreamMatches.some((match) => match.statut !== 'a_venir')) {
    throw new ConflictError('Impossible de reorganiser car un tour suivant a deja commence.');
  }

  const teamIds = Array.from(
    new Set(
      selectedMatches
        .flatMap((match) => [match.team_a_id, match.team_b_id])
        .filter((teamId): teamId is string => Boolean(teamId))
    )
  );
  const slots = Array.from(
    new Set(selectedMatches.map((match) => match.slot).filter((slot): slot is string => Boolean(slot)))
  ).sort((slotA, slotB) => slotA.localeCompare(slotB, undefined, { numeric: true }));

  if (teamIds.length !== slots.length * 2) {
    throw new ValidationError('Toutes les equipes du tour doivent etre connues avant la reorganisation.');
  }

  const qualifiedByTeamId = new Map(
    qualifiersOverview.qualifiedTeams.map((qualifiedTeam) => [qualifiedTeam.team.id, qualifiedTeam])
  );
  const teams = teamIds.map((teamId) => qualifiedByTeamId.get(teamId));

  if (teams.some((team) => !team)) {
    throw new ValidationError('Impossible de retrouver les informations des qualifies.');
  }

  const selectedFormat = qualifiersOverview.selectedFormat;
  const firstPhase = selectedFormat ? getPhases(selectedFormat.qualified_total)[0] : phase;
  const currentPairsSignature = slots
    .map((slot) => {
      const slotTeamIds = Array.from(
        new Set(
          selectedMatches
            .filter((match) => match.slot === slot)
            .flatMap((match) => [match.team_a_id, match.team_b_id])
            .filter((teamId): teamId is string => Boolean(teamId))
        )
      );

      return slotTeamIds.sort().join('-');
    })
    .join('|');
  const buildPairs = () =>
    phase === firstPhase
      ? buildRandomizedFirstRoundPairs(teams as QualifiedTeam[])
      : pairRandomSeeds(teams as QualifiedTeam[]);
  let pairs = buildPairs();

  for (let attempt = 0; attempt < 8 && getPairsSignature(pairs) === currentPairsSignature; attempt += 1) {
    pairs = buildPairs();
  }

  if (pairs.length !== slots.length) {
    throw new ValidationError('Impossible de recomposer toutes les confrontations.');
  }

  for (const [slotIndex, slot] of slots.entries()) {
    const pair = pairs[slotIndex];
    const slotMatches = selectedMatches
      .filter((match) => match.slot === slot)
      .sort((matchA, matchB) => matchA.leg - matchB.leg);

    for (const match of slotMatches) {
      const shouldInvert = match.leg === 2;
      const { error } = await supabase
        .from('matches')
        .update({
          team_a_id: shouldInvert ? pair[1].team.id : pair[0].team.id,
          team_b_id: shouldInvert ? pair[0].team.id : pair[1].team.id,
          score_a: null,
          score_b: null,
          penalty_score_a: null,
          penalty_score_b: null,
          winner_team_id: null,
          started_at: null,
          finished_at: null,
        })
        .eq('id', match.id);

      if (error) {
        throw new DatabaseError(`Failed to reorganize round: ${error.message}`);
      }
    }
  }

  for (const match of downstreamMatches) {
    const { error } = await supabase
      .from('matches')
      .update({
        team_a_id: null,
        team_b_id: null,
        score_a: null,
        score_b: null,
        penalty_score_a: null,
        penalty_score_b: null,
        winner_team_id: null,
        started_at: null,
        finished_at: null,
      })
      .eq('id', match.id);

    if (error) {
      throw new DatabaseError(`Failed to clear next rounds: ${error.message}`);
    }
  }
}

export async function resetBracket(supabase: SupabaseClient): Promise<void> {
  const { data: matches, error: matchesError } = await supabase
    .from('matches')
    .select('id, statut')
    .neq('phase', 'poule');

  if (matchesError) {
    throw new DatabaseError(`Failed to fetch bracket matches: ${matchesError.message}`);
  }

  const hasStartedMatch = (matches ?? []).some((match) => match.statut !== 'a_venir');

  if (hasStartedMatch) {
    throw new ConflictError('Impossible de regenerer l arbre apres le debut d un match final.');
  }

  const { error: deleteError } = await supabase
    .from('matches')
    .delete()
    .neq('phase', 'poule');

  if (deleteError) {
    throw new DatabaseError(`Failed to reset bracket: ${deleteError.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .update({
      status: 'group_finished',
      knockout_generated: false,
    })
    .eq('singleton_key', true);

  if (stateError) {
    throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
  }
}
