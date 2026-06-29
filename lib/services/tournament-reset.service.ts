import type { SupabaseClient } from '@supabase/supabase-js';
import { DatabaseError } from '@/lib/utils/errors';

async function deleteAllFrom(supabase: SupabaseClient, tableName: string) {
  const { error } = await supabase.from(tableName).delete().not('id', 'is', null);

  if (error) {
    throw new DatabaseError(`Failed to clear ${tableName}: ${error.message}`);
  }
}

export async function resetTournamentData(supabase: SupabaseClient): Promise<void> {
  const { error: stateBeforeDeleteError } = await supabase
    .from('tournament_state')
    .update({
      status: 'setup',
      format_validated: false,
      pools_generated: false,
      pools_validated: false,
      group_matches_generated: false,
      group_stage_finished: false,
      knockout_generated: false,
      selected_format_id: null,
    })
    .eq('singleton_key', true);

  if (stateBeforeDeleteError) {
    throw new DatabaseError(`Failed to reset tournament state: ${stateBeforeDeleteError.message}`);
  }

  await deleteAllFrom(supabase, 'matches');
  await deleteAllFrom(supabase, 'pool_teams');
  await deleteAllFrom(supabase, 'pools');
  await deleteAllFrom(supabase, 'paiements');
  await deleteAllFrom(supabase, 'players');
  await deleteAllFrom(supabase, 'teams');
  await deleteAllFrom(supabase, 'tournament_formats');

  const { data: state, error: stateError } = await supabase
    .from('tournament_state')
    .select('id')
    .eq('singleton_key', true)
    .maybeSingle();

  if (stateError) {
    throw new DatabaseError(`Failed to fetch tournament state: ${stateError.message}`);
  }

  if (!state) {
    const { error: insertError } = await supabase.from('tournament_state').insert({
      singleton_key: true,
      status: 'setup',
      format_validated: false,
      pools_generated: false,
      pools_validated: false,
      group_matches_generated: false,
      group_stage_finished: false,
      knockout_generated: false,
      selected_format_id: null,
    });

    if (insertError) {
      throw new DatabaseError(`Failed to initialize tournament state: ${insertError.message}`);
    }
  }
}
