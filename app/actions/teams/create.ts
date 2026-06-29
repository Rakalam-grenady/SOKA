'use server';

import { createClient } from '@/lib/supabase/server';
import { createTeam } from '@/lib/services/teams.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { CreateTeamInput } from '@/lib/types/team';

export async function createTeamAction(
  input: CreateTeamInput
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await createTeam(supabase, input);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
