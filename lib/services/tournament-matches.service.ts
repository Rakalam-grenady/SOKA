import type { SupabaseClient } from '@supabase/supabase-js';
import type { Team } from '@/lib/types/team';
import type { Match, Pool, PoolTeam, TournamentState } from '@/lib/types/tournament';
import { ConflictError, DatabaseError, ValidationError } from '@/lib/utils/errors';

export type MatchWithTeams = Match & {
  pool: Pool | null;
  team_a: Team | null;
  team_b: Team | null;
};

export type MatchesOverview = {
  matches: MatchWithTeams[];
  state: TournamentState | null;
  pools: Array<Pool & { teams: Array<PoolTeam & { team: Team }> }>;
};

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

async function getPoolsWithTeams(
  supabase: SupabaseClient
): Promise<Array<Pool & { teams: Array<PoolTeam & { team: Team }> }>> {
  const [poolsResult, poolTeamsResult] = await Promise.all([
    supabase.from('pools').select('*').order('position', { ascending: true }),
    supabase
      .from('pool_teams')
      .select('*, team:teams(*)')
      .order('position', { ascending: true }),
  ]);

  if (poolsResult.error) {
    throw new DatabaseError(`Failed to fetch pools: ${poolsResult.error.message}`);
  }

  if (poolTeamsResult.error) {
    throw new DatabaseError(`Failed to fetch pool teams: ${poolTeamsResult.error.message}`);
  }

  const poolTeams = (poolTeamsResult.data ?? []) as Array<PoolTeam & { team: Team }>;

  return ((poolsResult.data ?? []) as Pool[]).map((pool) => ({
    ...pool,
    teams: poolTeams.filter((item) => item.pool_id === pool.id),
  }));
}

export async function getMatchesOverview(supabase: SupabaseClient): Promise<MatchesOverview> {
  const [state, pools, matchesResult] = await Promise.all([
    getState(supabase),
    getPoolsWithTeams(supabase),
    supabase
      .from('matches')
      .select('*, pool:pools(*), team_a:teams!matches_team_a_id_fkey(*), team_b:teams!matches_team_b_id_fkey(*)')
      .order('ordre_match', { ascending: true }),
  ]);

  if (matchesResult.error) {
    throw new DatabaseError(`Failed to fetch matches: ${matchesResult.error.message}`);
  }

  return {
    state,
    pools,
    matches: (matchesResult.data ?? []) as MatchWithTeams[],
  };
}

function createPoolMatchRows(
  pools: Array<Pool & { teams: Array<PoolTeam & { team: Team }> }>,
  roundTrip: boolean
) {
  let order = 1;

  return pools.flatMap((pool) => {
    const rows: Array<{
      phase: 'poule';
      pool_id: string;
      team_a_id: string;
      team_b_id: string;
      statut: 'a_venir';
      ordre_match: number;
      leg: 1 | 2;
    }> = [];

    for (let indexA = 0; indexA < pool.teams.length; indexA += 1) {
      for (let indexB = indexA + 1; indexB < pool.teams.length; indexB += 1) {
        const teamAId = pool.teams[indexA].team_id;
        const teamBId = pool.teams[indexB].team_id;

        rows.push({
          phase: 'poule',
          pool_id: pool.id,
          team_a_id: teamAId,
          team_b_id: teamBId,
          statut: 'a_venir',
          ordre_match: order,
          leg: 1,
        });
        order += 1;

        if (roundTrip) {
          rows.push({
            phase: 'poule',
            pool_id: pool.id,
            team_a_id: teamBId,
            team_b_id: teamAId,
            statut: 'a_venir',
            ordre_match: order,
            leg: 2,
          });
          order += 1;
        }
      }
    }

    return rows;
  });
}

export async function generateGroupMatches(
  supabase: SupabaseClient,
  roundTrip: boolean
): Promise<void> {
  const state = await getState(supabase);

  if (!state?.pools_validated) {
    throw new ConflictError('Les poules doivent etre validees avant de generer les matchs.');
  }

  if (state.group_matches_generated) {
    throw new ConflictError('Les matchs de poule sont deja generes.');
  }

  const { count, error: existingError } = await supabase
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .eq('phase', 'poule');

  if (existingError) {
    throw new DatabaseError(`Failed to count matches: ${existingError.message}`);
  }

  if ((count ?? 0) > 0) {
    throw new ConflictError('Des matchs de poule existent deja.');
  }

  const pools = await getPoolsWithTeams(supabase);

  if (pools.length === 0) {
    throw new ValidationError('Aucune poule disponible.');
  }

  const incompletePool = pools.find((pool) => pool.teams.length !== pool.expected_teams_count);

  if (incompletePool) {
    throw new ValidationError(`${incompletePool.nom} est incomplete.`);
  }

  const rows = createPoolMatchRows(pools, roundTrip);

  if (rows.length === 0) {
    throw new ValidationError('Aucun match a generer.');
  }

  const { error: insertError } = await supabase.from('matches').insert(rows);

  if (insertError) {
    throw new DatabaseError(`Failed to generate group matches: ${insertError.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .update({
      status: 'group_stage',
      group_matches_generated: true,
      group_stage_finished: false,
    })
    .eq('singleton_key', true);

  if (stateError) {
    throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
  }
}

export async function resetGroupMatches(supabase: SupabaseClient): Promise<void> {
  const { data: matches, error: matchesError } = await supabase
    .from('matches')
    .select('id, statut')
    .eq('phase', 'poule');

  if (matchesError) {
    throw new DatabaseError(`Failed to fetch group matches: ${matchesError.message}`);
  }

  const hasStartedMatch = (matches ?? []).some((match) => match.statut !== 'a_venir');

  if (hasStartedMatch) {
    throw new ConflictError('Impossible de revenir en arriere apres le debut ou la fin d un match.');
  }

  const { error: deleteError } = await supabase.from('matches').delete().eq('phase', 'poule');

  if (deleteError) {
    throw new DatabaseError(`Failed to reset group matches: ${deleteError.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .update({
      status: 'pools_validated',
      group_matches_generated: false,
      group_stage_finished: false,
    })
    .eq('singleton_key', true);

  if (stateError) {
    throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
  }
}

export async function startMatch(supabase: SupabaseClient, matchId: string): Promise<void> {
  const { data: match, error: matchError } = await supabase
    .from('matches')
    .select('id, statut')
    .eq('id', matchId)
    .single();

  if (matchError || !match) {
    throw new ValidationError('Match introuvable.');
  }

  if (match.statut === 'termine') {
    throw new ConflictError('Ce match est deja termine.');
  }

  if (match.statut === 'en_cours') {
    return;
  }

  const { data: runningMatch, error: runningError } = await supabase
    .from('matches')
    .select('id')
    .eq('statut', 'en_cours')
    .neq('id', matchId)
    .limit(1)
    .maybeSingle();

  if (runningError) {
    throw new DatabaseError(`Failed to check running matches: ${runningError.message}`);
  }

  if (runningMatch) {
    throw new ConflictError('Un autre match est deja en cours sur le terrain.');
  }

  const { error } = await supabase
    .from('matches')
    .update({
      statut: 'en_cours',
      started_at: new Date().toISOString(),
    })
    .eq('id', matchId);

  if (error) {
    throw new DatabaseError(`Failed to start match: ${error.message}`);
  }
}

export async function finishMatch(
  supabase: SupabaseClient,
  matchId: string,
  scoreA: number,
  scoreB: number,
  penaltyScoreA?: number,
  penaltyScoreB?: number
): Promise<void> {
  if (!Number.isInteger(scoreA) || !Number.isInteger(scoreB) || scoreA < 0 || scoreB < 0) {
    throw new ValidationError('Les scores doivent etre des nombres entiers positifs.');
  }

  const hasPenaltyScores = penaltyScoreA !== undefined || penaltyScoreB !== undefined;

  if (
    hasPenaltyScores &&
    (!Number.isInteger(penaltyScoreA) ||
      !Number.isInteger(penaltyScoreB) ||
      (penaltyScoreA ?? -1) < 0 ||
      (penaltyScoreB ?? -1) < 0 ||
      penaltyScoreA === penaltyScoreB)
  ) {
    throw new ValidationError('Les tirs au but doivent designer un vainqueur.');
  }

  const winnerTeamColumn =
    scoreA > scoreB ? 'team_a_id' : scoreB > scoreA ? 'team_b_id' : null;

  const { data: match, error: matchError } = await supabase
    .from('matches')
    .select('id, phase, statut, team_a_id, team_b_id, slot')
    .eq('id', matchId)
    .single();

  if (matchError || !match) {
    throw new ValidationError('Match introuvable.');
  }

  if (match.statut === 'termine') {
    throw new ConflictError('Ce match est deja termine.');
  }

  if (match.phase === 'poule' && hasPenaltyScores) {
    throw new ValidationError('Les tirs au but sont reserves a la phase finale.');
  }

  let winnerTeamId =
    winnerTeamColumn === 'team_a_id'
      ? match.team_a_id
      : winnerTeamColumn === 'team_b_id'
        ? match.team_b_id
        : null;

  if (match.phase !== 'poule' && hasPenaltyScores) {
    winnerTeamId = (penaltyScoreA ?? 0) > (penaltyScoreB ?? 0) ? match.team_a_id : match.team_b_id;
  }

  if (match.phase !== 'poule' && match.slot) {
    const { data: tieMatches, error: tieError } = await supabase
      .from('matches')
      .select('id, team_a_id, team_b_id, score_a, score_b, statut')
      .eq('phase', match.phase)
      .eq('slot', match.slot);

    if (tieError) {
      throw new DatabaseError(`Failed to fetch tie matches: ${tieError.message}`);
    }

    const otherMatches = (tieMatches ?? []).filter((tieMatch) => tieMatch.id !== matchId);
    const isTieCompleteAfterThisMatch = otherMatches.every((tieMatch) => tieMatch.statut === 'termine');

    if (isTieCompleteAfterThisMatch) {
      const aggregate = new Map<string, number>();

      for (const tieMatch of otherMatches) {
        if (
          !tieMatch.team_a_id ||
          !tieMatch.team_b_id ||
          tieMatch.score_a === null ||
          tieMatch.score_b === null
        ) {
          continue;
        }

        aggregate.set(tieMatch.team_a_id, (aggregate.get(tieMatch.team_a_id) ?? 0) + tieMatch.score_a);
        aggregate.set(tieMatch.team_b_id, (aggregate.get(tieMatch.team_b_id) ?? 0) + tieMatch.score_b);
      }

      if (match.team_a_id && match.team_b_id) {
        aggregate.set(match.team_a_id, (aggregate.get(match.team_a_id) ?? 0) + scoreA);
        aggregate.set(match.team_b_id, (aggregate.get(match.team_b_id) ?? 0) + scoreB);
      }

      const [teamAId, teamBId] = Array.from(aggregate.keys());

      if (teamAId && teamBId && aggregate.get(teamAId) === aggregate.get(teamBId) && !hasPenaltyScores) {
        throw new ValidationError('Une seance de tirs au but est requise pour departager ce match.');
      }
    }
  }

  const updateData: {
    score_a: number;
    score_b: number;
    penalty_score_a?: number;
    penalty_score_b?: number;
    winner_team_id: string | null;
    statut: 'termine';
    started_at?: string;
    finished_at: string;
  } = {
    score_a: scoreA,
    score_b: scoreB,
    winner_team_id: winnerTeamId,
    statut: 'termine',
    finished_at: new Date().toISOString(),
  };

  if (match.statut === 'a_venir') {
    updateData.started_at = new Date().toISOString();
  }

  if (hasPenaltyScores) {
    updateData.penalty_score_a = penaltyScoreA;
    updateData.penalty_score_b = penaltyScoreB;
  }

  const { error } = await supabase
    .from('matches')
    .update(updateData)
    .eq('id', matchId);

  if (error) {
    throw new DatabaseError(`Failed to finish match: ${error.message}`);
  }

  if (match.phase === 'poule') {
    const { count: remainingCount, error: remainingError } = await supabase
      .from('matches')
      .select('id', { count: 'exact', head: true })
      .eq('phase', 'poule')
      .neq('statut', 'termine');

    if (remainingError) {
      throw new DatabaseError(`Failed to count remaining matches: ${remainingError.message}`);
    }

    if ((remainingCount ?? 0) === 0) {
      const { error: stateError } = await supabase
        .from('tournament_state')
        .update({
          status: 'group_finished',
          group_stage_finished: true,
        })
        .eq('singleton_key', true);

      if (stateError) {
        throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
      }
    }
  } else {
    await advanceKnockoutWinner(supabase, match.id);
  }
}

async function advanceKnockoutWinner(supabase: SupabaseClient, matchId: string): Promise<void> {
  const { data: currentMatch, error: currentError } = await supabase
    .from('matches')
    .select('id, phase, slot')
    .eq('id', matchId)
    .single();

  if (currentError || !currentMatch?.slot) {
    return;
  }

  const { data: tieMatches, error: tieError } = await supabase
    .from('matches')
    .select('id, phase, slot, team_a_id, team_b_id, score_a, score_b, penalty_score_a, penalty_score_b, winner_team_id, statut, next_match_id, next_match_slot')
    .eq('phase', currentMatch.phase)
    .eq('slot', currentMatch.slot)
    .order('leg', { ascending: true });

  if (tieError || !tieMatches?.length) {
    return;
  }

  if (tieMatches.some((match) => match.statut !== 'termine')) {
    return;
  }

  const goalsByTeam = new Map<string, number>();

  for (const match of tieMatches) {
    if (
      !match.team_a_id ||
      !match.team_b_id ||
      match.score_a === null ||
      match.score_b === null
    ) {
      return;
    }

    goalsByTeam.set(match.team_a_id, (goalsByTeam.get(match.team_a_id) ?? 0) + match.score_a);
    goalsByTeam.set(match.team_b_id, (goalsByTeam.get(match.team_b_id) ?? 0) + match.score_b);
  }

  const [teamAId, teamBId] = Array.from(goalsByTeam.keys());

  if (!teamAId || !teamBId) {
    return;
  }

  const teamAGoals = goalsByTeam.get(teamAId) ?? 0;
  const teamBGoals = goalsByTeam.get(teamBId) ?? 0;

  const penaltyMatch = tieMatches.find(
    (match) =>
      match.penalty_score_a !== null &&
      match.penalty_score_b !== null &&
      match.winner_team_id
  );

  if (teamAGoals === teamBGoals && !penaltyMatch?.winner_team_id) {
    return;
  }

  const winnerTeamId =
    teamAGoals === teamBGoals
      ? penaltyMatch?.winner_team_id
      : teamAGoals > teamBGoals ? teamAId : teamBId;

  if (!winnerTeamId) {
    return;
  }
  const referenceMatch = tieMatches.find((match) => match.next_match_id) ?? tieMatches[0];

  if (!referenceMatch.next_match_id) {
    if (currentMatch.phase === 'finale') {
      const { error: stateError } = await supabase
        .from('tournament_state')
        .update({ status: 'finished' })
        .eq('singleton_key', true);

      if (stateError) {
        throw new DatabaseError(`Failed to finish tournament: ${stateError.message}`);
      }
    }

    return;
  }

  const { data: nextMatch, error: nextMatchError } = await supabase
    .from('matches')
    .select('id, phase, slot')
    .eq('id', referenceMatch.next_match_id)
    .single();

  if (nextMatchError || !nextMatch?.slot) {
    throw new DatabaseError('Failed to fetch next match.');
  }

  const { data: nextTieMatches, error: nextTieError } = await supabase
    .from('matches')
    .select('id, leg')
    .eq('phase', nextMatch.phase)
    .eq('slot', nextMatch.slot);

  if (nextTieError) {
    throw new DatabaseError(`Failed to fetch next tie: ${nextTieError.message}`);
  }

  for (const nextTieMatch of nextTieMatches ?? []) {
    const isReturnLeg = nextTieMatch.leg === 2;
    const targetColumn =
      referenceMatch.next_match_slot === 'B'
        ? isReturnLeg ? 'team_a_id' : 'team_b_id'
        : isReturnLeg ? 'team_b_id' : 'team_a_id';
    const { error: advanceError } = await supabase
      .from('matches')
      .update({ [targetColumn]: winnerTeamId })
      .eq('id', nextTieMatch.id);

    if (advanceError) {
      throw new DatabaseError(`Failed to advance winner: ${advanceError.message}`);
    }
  }
}
