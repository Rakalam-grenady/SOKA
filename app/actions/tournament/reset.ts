'use server';

import { createClient } from '@/lib/supabase/server';
import { resetTournamentData } from '@/lib/services/tournament-reset.service';
import type { ApiResponse } from '@/lib/types/common';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export async function resetTournamentDataAction(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await resetTournamentData(supabase);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
