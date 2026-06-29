'use server';

import { createClient } from '@/lib/supabase/server';
import { getTeams, createTeam, updateTeam, deleteTeam } from '@/lib/services/teams.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { Team, CreateTeamInput, UpdateTeamInput } from '@/lib/types/team';
import type { ApiResponse } from '@/lib/types/common';

/**
 * Get all teams
 */
export async function listTeamsAction(): Promise<ApiResponse<Team[]>> {
  try {
    const supabase = await createClient();
    const teams = await getTeams(supabase);
    return { success: true, data: teams };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}

/**
 * Create a new team
 */
export async function createTeamAction(input: CreateTeamInput): Promise<ApiResponse<Team>> {
  try {
    const supabase = await createClient();
    const team = await createTeam(supabase, input);
    return { success: true, data: team };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}

/**
 * Update a team
 */
export async function updateTeamAction(
  id: string,
  input: UpdateTeamInput
): Promise<ApiResponse<Team>> {
  try {
    const supabase = await createClient();
    const team = await updateTeam(supabase, id, input);
    return { success: true, data: team };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}

/**
 * Delete a team
 */
export async function deleteTeamAction(id: string): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await deleteTeam(supabase, id);
    return { success: true };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}
