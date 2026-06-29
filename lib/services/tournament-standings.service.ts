import type { SupabaseClient } from '@supabase/supabase-js';
import type { Team } from '@/lib/types/team';
import type { Match, Pool, PoolTeam, TournamentState } from '@/lib/types/tournament';
import { DatabaseError } from '@/lib/utils/errors';

export type TeamStanding = {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  rank: number;
};

export type PoolStanding = Pool & {
  standings: TeamStanding[];
};

export type StandingsOverview = {
  pools: PoolStanding[];
  state: TournamentState | null;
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

export async function getStandingsOverview(supabase: SupabaseClient): Promise<StandingsOverview> {
  const [state, poolsResult, poolTeamsResult, matchesResult] = await Promise.all([
    getState(supabase),
    supabase.from('pools').select('*').order('position', { ascending: true }),
    supabase
      .from('pool_teams')
      .select('*, team:teams(*)')
      .order('position', { ascending: true }),
    supabase
      .from('matches')
      .select('*')
      .eq('phase', 'poule')
      .eq('statut', 'termine'),
  ]);

  if (poolsResult.error) {
    throw new DatabaseError(`Failed to fetch pools: ${poolsResult.error.message}`);
  }

  if (poolTeamsResult.error) {
    throw new DatabaseError(`Failed to fetch pool teams: ${poolTeamsResult.error.message}`);
  }

  if (matchesResult.error) {
    throw new DatabaseError(`Failed to fetch matches: ${matchesResult.error.message}`);
  }

  const poolTeams = (poolTeamsResult.data ?? []) as Array<PoolTeam & { team: Team }>;
  const matches = (matchesResult.data ?? []) as Match[];

  const pools = ((poolsResult.data ?? []) as Pool[]).map((pool) => {
    const rows = poolTeams
      .filter((poolTeam) => poolTeam.pool_id === pool.id)
      .map((poolTeam) => ({
        team: poolTeam.team,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
        rank: 0,
      }));

    const byTeamId = new Map(rows.map((row) => [row.team.id, row]));
    const poolMatches = matches.filter((match) => match.pool_id === pool.id);

    for (const match of poolMatches) {
      if (
        !match.team_a_id ||
        !match.team_b_id ||
        match.score_a === null ||
        match.score_b === null
      ) {
        continue;
      }

      const teamA = byTeamId.get(match.team_a_id);
      const teamB = byTeamId.get(match.team_b_id);

      if (!teamA || !teamB) {
        continue;
      }

      teamA.played += 1;
      teamB.played += 1;
      teamA.goalsFor += match.score_a;
      teamA.goalsAgainst += match.score_b;
      teamB.goalsFor += match.score_b;
      teamB.goalsAgainst += match.score_a;

      if (match.score_a > match.score_b) {
        teamA.won += 1;
        teamA.points += 3;
        teamB.lost += 1;
      } else if (match.score_b > match.score_a) {
        teamB.won += 1;
        teamB.points += 3;
        teamA.lost += 1;
      } else {
        teamA.drawn += 1;
        teamB.drawn += 1;
        teamA.points += 1;
        teamB.points += 1;
      }
    }

    const standings = rows
      .map((row) => ({
        ...row,
        goalDifference: row.goalsFor - row.goalsAgainst,
      }))
      .sort((teamA, teamB) => {
        if (teamB.points !== teamA.points) return teamB.points - teamA.points;
        if (teamB.goalDifference !== teamA.goalDifference) return teamB.goalDifference - teamA.goalDifference;
        if (teamB.goalsFor !== teamA.goalsFor) return teamB.goalsFor - teamA.goalsFor;
        if (teamA.goalsAgainst !== teamB.goalsAgainst) return teamA.goalsAgainst - teamB.goalsAgainst;
        return teamA.team.nom.localeCompare(teamB.team.nom);
      })
      .map((row, index) => ({
        ...row,
        rank: index + 1,
      }));

    return {
      ...pool,
      standings,
    };
  });

  return {
    pools,
    state,
  };
}
