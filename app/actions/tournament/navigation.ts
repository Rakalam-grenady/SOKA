'use server';

import { createClient } from '@/lib/supabase/server';
import { getTournamentState } from '@/lib/services/tournament-format.service';
import type { ApiResponse } from '@/lib/types/common';
import type { TournamentState } from '@/lib/types/tournament';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export async function getTournamentNavigationStateAction(): Promise<ApiResponse<TournamentState | null>> {
  try {
    const supabase = await createClient();
    const state = await getTournamentState(supabase);

    return { success: true, data: state };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
