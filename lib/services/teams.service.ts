'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Team, CreateTeamInput, UpdateTeamInput } from '@/lib/types/team';
import { validateTeamData } from '@/lib/utils/validation';
import { DatabaseError, NotFoundError } from '@/lib/utils/errors';

/**
 * Team service - Contains all team-related business logic
 */

export async function getTeams(supabase: SupabaseClient): Promise<Team[]> {
  try {
    const { data, error } = await supabase
      .from('teams')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new DatabaseError(`Failed to fetch teams: ${error.message}`);
    }

    console.log('Fetched teams:', data);

    return data || [];
  } catch (error) {
    if (error instanceof DatabaseError) throw error;
    throw new DatabaseError('Failed to fetch teams');
  }
}

export async function getTeamById(
  supabase: SupabaseClient,
  id: string
): Promise<Team> {
  try {
    const { data, error } = await supabase
      .from('teams')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundError('Team');
    }

    return data;
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    throw new DatabaseError('Failed to fetch team');
  }
}

export async function createTeam(
  supabase: SupabaseClient,
  input: CreateTeamInput
): Promise<Team> {
  try {
    // Validate input
    const validated = validateTeamData(input);
    const { data, error } = await supabase
      .from('teams')
      .insert([
        {
          nom: validated.nom,
          statut_paiement: validated.statut_paiement,
          montant_paye: validated.montant_paye,
          frais_inscription: validated.frais_inscription,
        },
      ])
      .select()
      .single();

    if (error) {
      throw new DatabaseError(`Failed to create team: ${error.message}`);
    }

    return data;
  } catch (error) {
    if (error instanceof DatabaseError) throw error;
    throw new DatabaseError('Failed to create team');
  }
}

export async function updateTeam(
  supabase: SupabaseClient,
  id: string,
  input: UpdateTeamInput
): Promise<Team> {
  try {
    // Verify team exists
    await getTeamById(supabase, id);

    const { data, error } = await supabase
      .from('teams')
      .update(input)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new DatabaseError(`Failed to update team: ${error.message}`);
    }

    return data;
  } catch (error) {
    if (error instanceof DatabaseError || error instanceof NotFoundError) throw error;
    throw new DatabaseError('Failed to update team');
  }
}

export async function deleteTeam(
  supabase: SupabaseClient,
  id: string
): Promise<void> {
  try {
    // Verify team exists
    await getTeamById(supabase, id);

    const { error } = await supabase.from('teams').delete().eq('id', id);

    if (error) {
      throw new DatabaseError(`Failed to delete team: ${error.message}`);
    }
  } catch (error) {
    if (error instanceof DatabaseError || error instanceof NotFoundError) throw error;
    throw new DatabaseError('Failed to delete team');
  }
}
