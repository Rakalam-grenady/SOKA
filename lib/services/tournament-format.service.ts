import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  TournamentFormat,
  TournamentFormatInput,
  TournamentState,
} from '@/lib/types/tournament';
import { ConflictError, DatabaseError } from '@/lib/utils/errors';

const formatRules: Record<number, Omit<TournamentFormatInput, 'nb_teams' | 'is_recommended'>> = {
  4: {
    nb_pools: 1,
    distribution: [4],
    qualified_total: 4,
    qualified_per_pool: 4,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Demi -> Finale',
  },
  5: {
    nb_pools: 1,
    distribution: [5],
    qualified_total: 4,
    qualified_per_pool: 4,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Demi -> Finale',
  },
  6: {
    nb_pools: 2,
    distribution: [3, 3],
    qualified_total: 4,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Demi -> Finale',
  },
  7: {
    nb_pools: 2,
    distribution: [4, 3],
    qualified_total: 4,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Demi -> Finale',
  },
  8: {
    nb_pools: 2,
    distribution: [4, 4],
    qualified_total: 4,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Demi -> Finale',
  },
  9: {
    nb_pools: 3,
    distribution: [3, 3, 3],
    qualified_total: 4,
    qualified_per_pool: 1,
    best_second_count: 1,
    best_third_count: 0,
    knockout_label: 'Demi -> Finale',
  },
  10: {
    nb_pools: 3,
    distribution: [4, 3, 3],
    qualified_total: 8,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 2,
    knockout_label: 'Quart -> Demi -> Finale',
  },
  11: {
    nb_pools: 3,
    distribution: [4, 4, 3],
    qualified_total: 8,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 2,
    knockout_label: 'Quart -> Demi -> Finale',
  },
  12: {
    nb_pools: 3,
    distribution: [4, 4, 4],
    qualified_total: 8,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 2,
    knockout_label: 'Quart -> Demi -> Finale',
  },
  13: {
    nb_pools: 4,
    distribution: [4, 3, 3, 3],
    qualified_total: 8,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Quart -> Demi -> Finale',
  },
  14: {
    nb_pools: 4,
    distribution: [4, 4, 3, 3],
    qualified_total: 8,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Quart -> Demi -> Finale',
  },
  15: {
    nb_pools: 4,
    distribution: [4, 4, 4, 3],
    qualified_total: 8,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Quart -> Demi -> Finale',
  },
  16: {
    nb_pools: 4,
    distribution: [4, 4, 4, 4],
    qualified_total: 8,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: 'Quart -> Demi -> Finale',
  },
  17: {
    nb_pools: 5,
    distribution: [4, 4, 3, 3, 3],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 6,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  18: {
    nb_pools: 5,
    distribution: [4, 4, 4, 3, 3],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 6,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  19: {
    nb_pools: 5,
    distribution: [4, 4, 4, 4, 3],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 6,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  20: {
    nb_pools: 5,
    distribution: [4, 4, 4, 4, 4],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 6,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  21: {
    nb_pools: 6,
    distribution: [4, 4, 4, 3, 3, 3],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 4,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  22: {
    nb_pools: 6,
    distribution: [4, 4, 4, 4, 3, 3],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 4,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  23: {
    nb_pools: 6,
    distribution: [4, 4, 4, 4, 4, 3],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 4,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  24: {
    nb_pools: 6,
    distribution: [4, 4, 4, 4, 4, 4],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 4,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  31: {
    nb_pools: 8,
    distribution: [4, 4, 4, 4, 4, 4, 4, 3],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
  32: {
    nb_pools: 8,
    distribution: [4, 4, 4, 4, 4, 4, 4, 4],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 0,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  },
};

for (let teamCount = 25; teamCount <= 30; teamCount += 1) {
  const fiveTeamPools = teamCount - 24;
  formatRules[teamCount] = {
    nb_pools: 6,
    distribution: [
      ...Array.from({ length: fiveTeamPools }, () => 5),
      ...Array.from({ length: 6 - fiveTeamPools }, () => 4),
    ],
    qualified_total: 16,
    qualified_per_pool: 2,
    best_second_count: 0,
    best_third_count: 4,
    knockout_label: '8e -> Quart -> Demi -> Finale',
  };
}

export function getPredictedFormats(nbTeams: number): TournamentFormatInput[] {
  const rule = formatRules[nbTeams];

  if (!rule) {
    return [];
  }

  return [
    {
      nb_teams: nbTeams,
      ...rule,
      is_recommended: true,
    },
  ];
}

export async function getTeamCount(supabase: SupabaseClient): Promise<number> {
  const { count, error } = await supabase
    .from('teams')
    .select('id', { count: 'exact', head: true });

  if (error) {
    throw new DatabaseError(`Failed to count teams: ${error.message}`);
  }

  return count ?? 0;
}

export async function getTournamentState(
  supabase: SupabaseClient
): Promise<TournamentState | null> {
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

export async function getSelectedTournamentFormat(
  supabase: SupabaseClient
): Promise<TournamentFormat | null> {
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

export async function selectTournamentFormat(
  supabase: SupabaseClient,
  input: TournamentFormatInput
): Promise<TournamentFormat> {
  const { error: resetError } = await supabase
    .from('tournament_formats')
    .update({ is_selected: false })
    .eq('is_selected', true);

  if (resetError) {
    throw new DatabaseError(`Failed to reset selected format: ${resetError.message}`);
  }

  const { data, error } = await supabase
    .from('tournament_formats')
    .insert({
      nb_teams: input.nb_teams,
      nb_pools: input.nb_pools,
      distribution: input.distribution,
      qualified_total: input.qualified_total,
      qualified_per_pool: input.qualified_per_pool,
      best_second_count: input.best_second_count,
      best_third_count: input.best_third_count,
      knockout_label: input.knockout_label,
      is_recommended: input.is_recommended,
      is_selected: true,
    })
    .select()
    .single();

  if (error) {
    throw new DatabaseError(`Failed to select tournament format: ${error.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .upsert(
      {
        singleton_key: true,
        status: 'format_validated',
        format_validated: true,
        selected_format_id: data.id,
      },
      { onConflict: 'singleton_key' }
    );

  if (stateError) {
    throw new DatabaseError(`Failed to update tournament state: ${stateError.message}`);
  }

  return data;
}

export async function invalidateTournamentFormat(
  supabase: SupabaseClient
): Promise<void> {
  const state = await getTournamentState(supabase);

  if (
    state?.pools_generated ||
    state?.pools_validated ||
    state?.group_matches_generated ||
    state?.knockout_generated
  ) {
    throw new ConflictError(
      'Le format ne peut plus etre invalide apres la generation des poules ou des matchs.'
    );
  }

  const { error: formatError } = await supabase
    .from('tournament_formats')
    .update({ is_selected: false })
    .eq('is_selected', true);

  if (formatError) {
    throw new DatabaseError(`Failed to invalidate selected format: ${formatError.message}`);
  }

  const { error: stateError } = await supabase
    .from('tournament_state')
    .upsert(
      {
        singleton_key: true,
        status: 'setup',
        format_validated: false,
        pools_generated: false,
        pools_validated: false,
        group_matches_generated: false,
        group_stage_finished: false,
        knockout_generated: false,
        selected_format_id: null,
      },
      { onConflict: 'singleton_key' }
    );

  if (stateError) {
    throw new DatabaseError(`Failed to reset tournament state: ${stateError.message}`);
  }
}
