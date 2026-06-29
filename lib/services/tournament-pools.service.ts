import type { SupabaseClient } from '@supabase/supabase-js';
import type { Team } from '@/lib/types/team';
import type { Pool, PoolTeam, TournamentFormat, TournamentState } from '@/lib/types/tournament';
import { ConflictError, DatabaseError, NotFoundError, ValidationError } from '@/lib/utils/errors';

export type PoolWithTeams = Pool & {
  teams: Array<PoolTeam & { team: Team }>;
};

export type PoolsOverview = {
  teams: Team[];
  unassignedTeams: Team[];
  pools: PoolWithTeams[];
  selectedFormat: TournamentFormat | null;
  state: TournamentState | null;
};

function getPoolName(index: number) {
  return `Poule ${String.fromCharCode(65 + index)}`;
}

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

export async function getPoolsOverview(supabase: SupabaseClient): Promise<PoolsOverview> {
  const [selectedFormat, state, teamsResult, poolsResult, poolTeamsResult] = await Promise.all([
    getSelectedFormat(supabase),
    getState(supabase),
    supabase.from('teams').select('*').order('nom', { ascending: true }),
    supabase.from('pools').select('*').order('position', { ascending: true }),
    supabase
      .from('pool_teams')
      .select('*, team:teams(*)')
      .order('position', { ascending: true }),
  ]);

  if (teamsResult.error) {
    throw new DatabaseError(`Failed to fetch teams: ${teamsResult.error.message}`);
  }

  if (poolsResult.error) {
    throw new DatabaseError(`Failed to fetch pools: ${poolsResult.error.message}`);
  }

  if (poolTeamsResult.error) {
    throw new DatabaseError(`Failed to fetch pool teams: ${poolTeamsResult.error.message}`);
  }

  const teams = (teamsResult.data ?? []) as Team[];
  const poolTeams = (poolTeamsResult.data ?? []) as Array<PoolTeam & { team: Team }>;
  const assignedTeamIds = new Set(poolTeams.map((item) => item.team_id));

  const pools = ((poolsResult.data ?? []) as Pool[]).map((pool) => ({
    ...pool,
    teams: poolTeams.filter((item) => item.pool_id === pool.id),
  }));

  return {
    teams,
    unassignedTeams: teams.filter((team) => !assignedTeamIds.has(team.id)),
    pools,
    selectedFormat,
    state,
  };
}

export async function generatePools(supabase: SupabaseClient): Promise<void> {
  const [selectedFormat, state] = await Promise.all([getSelectedFormat(supabase), getState(supabase)]);

  if (!selectedFormat) {
    throw new NotFoundError('Selected tournament format');
  }

  if (!state?.format_validated) {
    throw new ConflictError('Le format doit etre valide avant de generer les poules.');
  }

  if (state.pools_validated || state.group_matches_generated || state.knockout_generated) {
    throw new ConflictError('Les poules ne peuvent plus etre regenerees a cette etape.');
  }

  const { count: teamCount, error: teamCountError } = await supabase
    .from('teams')
    .select('id', { count: 'exact', head: true });

  if (teamCountError) {
    throw new DatabaseError(`Failed to count teams: ${teamCountError.message}`);
  }

  if ((teamCount ?? 0) !== selectedFormat.nb_teams) {
    throw new ConflictError(
      'Le nombre d equipes a change. Invalide puis valide a nouveau le format avant de generer les poules.'
    );
  }

  const { error: deletePoolTeamsError } = await supabase
    .from('pool_teams')
    .delete()
    .not('id', 'is', null);

  if (deletePoolTeamsError) {
    throw new DatabaseError(`Failed to clear pool teams: ${deletePoolTeamsError.message}`);
  }

  const { error: deletePoolsError } = await supabase
    .from('pools')
    .delete()
    .not('id', 'is', null);

  if (deletePoolsError) {
    throw new DatabaseError(`Failed to clear pools: ${deletePoolsError.message}`);
  }

  const poolsToInsert = selectedFormat.distribution.map((expectedCount, index) => ({
    nom: getPoolName(index),
    position: index + 1,
    expected_teams_count: expectedCount,
  }));

  const { error: insertError } = await supabase.from('pools').insert(poolsToInsert);

  if (insertError) {
    throw new DatabaseError(`Failed to generate pools: ${insertError.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .update({
      status: 'pools_generated',
      pools_generated: true,
      pools_validated: false,
    })
    .eq('singleton_key', true);

  if (stateError) {
    throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
  }
}

export async function assignTeamToPool(
  supabase: SupabaseClient,
  teamId: string,
  poolId: string
): Promise<void> {
  const state = await getState(supabase);

  if (state?.pools_validated || state?.group_matches_generated) {
    throw new ConflictError('Les poules sont deja validees.');
  }

  const { data: pool, error: poolError } = await supabase
    .from('pools')
    .select('*')
    .eq('id', poolId)
    .single();

  if (poolError || !pool) {
    throw new NotFoundError('Pool');
  }

  const { count, error: countError } = await supabase
    .from('pool_teams')
    .select('id', { count: 'exact', head: true })
    .eq('pool_id', poolId)
    .neq('team_id', teamId);

  if (countError) {
    throw new DatabaseError(`Failed to count pool teams: ${countError.message}`);
  }

  if ((count ?? 0) >= pool.expected_teams_count) {
    throw new ValidationError('Cette poule est deja complete.');
  }

  const { error: deleteError } = await supabase.from('pool_teams').delete().eq('team_id', teamId);

  if (deleteError) {
    throw new DatabaseError(`Failed to move team: ${deleteError.message}`);
  }

  const { data: lastPosition, error: positionError } = await supabase
    .from('pool_teams')
    .select('position')
    .eq('pool_id', poolId)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (positionError) {
    throw new DatabaseError(`Failed to fetch last position: ${positionError.message}`);
  }

  const { error: insertError } = await supabase.from('pool_teams').insert({
    pool_id: poolId,
    team_id: teamId,
    position: (lastPosition?.position ?? 0) + 1,
  });

  if (insertError) {
    throw new DatabaseError(`Failed to assign team: ${insertError.message}`);
  }
}

export async function unassignTeamFromPool(supabase: SupabaseClient, teamId: string): Promise<void> {
  const state = await getState(supabase);

  if (state?.pools_validated || state?.group_matches_generated) {
    throw new ConflictError('Les poules sont deja validees.');
  }

  const { error } = await supabase.from('pool_teams').delete().eq('team_id', teamId);

  if (error) {
    throw new DatabaseError(`Failed to unassign team: ${error.message}`);
  }
}

export async function validatePools(supabase: SupabaseClient): Promise<void> {
  const overview = await getPoolsOverview(supabase);

  if (!overview.selectedFormat) {
    throw new NotFoundError('Selected tournament format');
  }

  if (overview.pools.length !== overview.selectedFormat.nb_pools) {
    throw new ValidationError('Genere les poules avant validation.');
  }

  if (overview.unassignedTeams.length > 0) {
    throw new ValidationError('Toutes les equipes doivent etre assignees avant validation.');
  }

  const incompletePool = overview.pools.find(
    (pool) => pool.teams.length !== pool.expected_teams_count
  );

  if (incompletePool) {
    throw new ValidationError(`${incompletePool.nom} doit contenir ${incompletePool.expected_teams_count} equipes.`);
  }

  const { error: poolsError } = await supabase
    .from('pools')
    .update({ is_validated: true })
    .not('id', 'is', null);

  if (poolsError) {
    throw new DatabaseError(`Failed to validate pools: ${poolsError.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .update({
      status: 'pools_validated',
      pools_validated: true,
    })
    .eq('singleton_key', true);

  if (stateError) {
    throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
  }
}

export async function unlockPools(supabase: SupabaseClient): Promise<void> {
  const state = await getState(supabase);

  if (state?.group_matches_generated || state?.knockout_generated) {
    throw new ConflictError('Les poules ne peuvent plus etre deverrouillees apres la generation des matchs.');
  }

  const { error: poolsError } = await supabase
    .from('pools')
    .update({ is_validated: false })
    .not('id', 'is', null);

  if (poolsError) {
    throw new DatabaseError(`Failed to unlock pools: ${poolsError.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .update({
      status: 'pools_generated',
      pools_validated: false,
    })
    .eq('singleton_key', true);

  if (stateError) {
    throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
  }
}
