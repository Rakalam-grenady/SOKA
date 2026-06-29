'use server';

import { createClient } from '@/lib/supabase/server';
import { getTeamById } from '@/lib/services/teams.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { Team } from '@/lib/types/team';

export async function getTeamDetailAction(
  id: string
): Promise<ApiResponse<Team>> {
  try {
    const supabase = await createClient();
    const team = await getTeamById(supabase, id);
    return { success: true, data: team };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
