import type { SupabaseClient } from '@supabase/supabase-js';
import type { Team } from '@/lib/types/team';
import type { Match, Pool, TournamentFormat, TournamentState } from '@/lib/types/tournament';
import { DatabaseError, ValidationError } from '@/lib/utils/errors';
import { getStandingsOverview, type PoolStanding, type TeamStanding } from '@/lib/services/tournament-standings.service';

export type QualifiedTeam = {
  team: Team;
  pool: Pool;
  source: 'direct' | 'best_second' | 'best_third';
  poolRank: number;
  standing: TeamStanding;
  comparisonStanding: TeamStanding;
  ignoredOpponentNames: string[];
  selected: boolean;
};

export type QualifiersOverview = {
  state: TournamentState | null;
  selectedFormat: TournamentFormat | null;
  pools: PoolStanding[];
  qualifiedTeams: QualifiedTeam[];
  directQualifiedTeams: QualifiedTeam[];
  bestSecondCandidates: QualifiedTeam[];
  bestThirdCandidates: QualifiedTeam[];
};

async function getSelectedFormat(supabase: SupabaseClient): Promise<TournamentFormat | null> {
  const { data, error } = await supabase
    .from('tournament_formats')
    .select('*')
    .eq('is_selected', true)
    .maybeSingle();

  if (error) {
    throw new DatabaseError(`Failed to fetch selected format: ${error.message}`);
  }

  return data;
}

async function getPoolMatches(supabase: SupabaseClient): Promise<Match[]> {
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .eq('phase', 'poule')
    .eq('statut', 'termine');

  if (error) {
    throw new DatabaseError(`Failed to fetch pool matches: ${error.message}`);
  }

  return (data ?? []) as Match[];
}

function emptyStanding(team: Team, rank: number): TeamStanding {
  return {
    team,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0,
    points: 0,
    rank,
  };
}

function applyMatchToStanding(standing: TeamStanding, goalsFor: number, goalsAgainst: number) {
  standing.played += 1;
  standing.goalsFor += goalsFor;
  standing.goalsAgainst += goalsAgainst;

  if (goalsFor > goalsAgainst) {
    standing.won += 1;
    standing.points += 3;
  } else if (goalsFor < goalsAgainst) {
    standing.lost += 1;
  } else {
    standing.drawn += 1;
    standing.points += 1;
  }

  standing.goalDifference = standing.goalsFor - standing.goalsAgainst;
}

function compareStandings(a: TeamStanding, b: TeamStanding) {
  if (b.points !== a.points) return b.points - a.points;
  if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
  if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
  if (a.goalsAgainst !== b.goalsAgainst) return a.goalsAgainst - b.goalsAgainst;
  return a.team.nom.localeCompare(b.team.nom);
}

function getNormalizedCandidate(
  pool: PoolStanding,
  candidate: TeamStanding,
  matches: Match[],
  comparisonPoolSize: number,
  source: QualifiedTeam['source'],
  selected: boolean
): QualifiedTeam {
  const ignoredRanksStart = comparisonPoolSize + 1;
  const ignoredOpponents = pool.standings
    .filter((standing) => standing.rank >= ignoredRanksStart)
    .map((standing) => standing.team);
  const ignoredOpponentIds = new Set(ignoredOpponents.map((team) => team.id));
  const normalized = emptyStanding(candidate.team, candidate.rank);

  const candidateMatches = matches.filter(
    (match) =>
      match.pool_id === pool.id &&
      match.team_a_id &&
      match.team_b_id &&
      match.score_a !== null &&
      match.score_b !== null &&
      (match.team_a_id === candidate.team.id || match.team_b_id === candidate.team.id)
  );

  for (const match of candidateMatches) {
    const opponentId = match.team_a_id === candidate.team.id ? match.team_b_id : match.team_a_id;

    if (opponentId && ignoredOpponentIds.has(opponentId)) {
      continue;
    }

    const goalsFor = match.team_a_id === candidate.team.id ? match.score_a : match.score_b;
    const goalsAgainst = match.team_a_id === candidate.team.id ? match.score_b : match.score_a;

    if (goalsFor === null || goalsAgainst === null) {
      continue;
    }

    applyMatchToStanding(normalized, goalsFor, goalsAgainst);
  }

  return {
    team: candidate.team,
    pool,
    source,
    poolRank: candidate.rank,
    standing: candidate,
    comparisonStanding: normalized,
    ignoredOpponentNames: ignoredOpponents.map((team) => team.nom),
    selected,
  };
}

function compareQualifiedCandidates(a: QualifiedTeam, b: QualifiedTeam) {
  const normalizedCompare = compareStandings(a.comparisonStanding, b.comparisonStanding);

  if (normalizedCompare !== 0) {
    return normalizedCompare;
  }

  return compareStandings(a.standing, b.standing);
}

export async function getQualifiersOverview(supabase: SupabaseClient): Promise<QualifiersOverview> {
  const [standingsOverview, selectedFormat, matches] = await Promise.all([
    getStandingsOverview(supabase),
    getSelectedFormat(supabase),
    getPoolMatches(supabase),
  ]);

  if (!selectedFormat) {
    throw new ValidationError('Aucun format valide.');
  }

  const directQualifiedTeams = standingsOverview.pools.flatMap((pool) =>
    pool.standings
      .filter((standing) => standing.rank <= selectedFormat.qualified_per_pool)
      .map((standing) =>
        getNormalizedCandidate(pool, standing, matches, pool.standings.length, 'direct', true)
      )
  );

  const comparisonPoolSize = Math.min(...standingsOverview.pools.map((pool) => pool.standings.length));
  const bestSecondCandidates = standingsOverview.pools
    .map((pool) => {
      const standing = pool.standings.find((item) => item.rank === selectedFormat.qualified_per_pool + 1);

      if (!standing) {
        return null;
      }

      return getNormalizedCandidate(pool, standing, matches, comparisonPoolSize, 'best_second', false);
    })
    .filter((candidate): candidate is QualifiedTeam => Boolean(candidate))
    .sort(compareQualifiedCandidates)
    .map((candidate, index) => ({
      ...candidate,
      selected: index < selectedFormat.best_second_count,
    }));

  const bestThirdCandidates = standingsOverview.pools
    .map((pool) => {
      const standing = pool.standings.find((item) => item.rank === 3);

      if (!standing) {
        return null;
      }

      return getNormalizedCandidate(pool, standing, matches, comparisonPoolSize, 'best_third', false);
    })
    .filter((candidate): candidate is QualifiedTeam => Boolean(candidate))
    .sort(compareQualifiedCandidates)
    .map((candidate, index) => ({
      ...candidate,
      selected: index < selectedFormat.best_third_count,
    }));

  const qualifiedTeams = [
    ...directQualifiedTeams,
    ...bestSecondCandidates.filter((candidate) => candidate.selected),
    ...bestThirdCandidates.filter((candidate) => candidate.selected),
  ];

  return {
    state: standingsOverview.state,
    selectedFormat,
    pools: standingsOverview.pools,
    qualifiedTeams,
    directQualifiedTeams,
    bestSecondCandidates,
    bestThirdCandidates,
  };
}
