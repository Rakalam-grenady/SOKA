'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Player, CreatePlayerInput, UpdatePlayerInput } from '@/lib/types/player';
import { DatabaseError, NotFoundError } from '@/lib/utils/errors';

export async function getPlayersByTeam(
  supabase: SupabaseClient,
  teamId: string
): Promise<Player[]> {
  try {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new DatabaseError(`Failed to fetch players: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    if (error instanceof DatabaseError) throw error;
    throw new DatabaseError('Failed to fetch players');
  }
}

export async function createPlayer(
  supabase: SupabaseClient,
  input: CreatePlayerInput
): Promise<Player> {
  try {
    const { data, error } = await supabase
      .from('players')
      .insert([input])
      .select()
      .single();

    if (error) {
      throw new DatabaseError(`Failed to create player: ${error.message}`);
    }

    return data;
  } catch (error) {
    if (error instanceof DatabaseError) throw error;
    throw new DatabaseError('Failed to create player');
  }
}

export async function updatePlayer(
  supabase: SupabaseClient,
  id: string,
  input: UpdatePlayerInput
): Promise<Player> {
  try {
    const { data, error } = await supabase
      .from('players')
      .update(input)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new NotFoundError('Player');
    }

    return data;
  } catch (error) {
    if (error instanceof DatabaseError || error instanceof NotFoundError) throw error;
    throw new DatabaseError('Failed to update player');
  }
}

export async function deletePlayer(
  supabase: SupabaseClient,
  id: string
): Promise<void> {
  try {
    const { error } = await supabase.from('players').delete().eq('id', id);

    if (error) {
      throw new DatabaseError(`Failed to delete player: ${error.message}`);
    }
  } catch (error) {
    if (error instanceof DatabaseError) throw error;
    throw new DatabaseError('Failed to delete player');
  }
}
