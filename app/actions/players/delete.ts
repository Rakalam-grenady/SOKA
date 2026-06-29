'use server';

import { createClient } from '@/lib/supabase/server';
import { deletePlayer } from '@/lib/services/player.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';

export async function deletePlayerAction(
  id: string
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await deletePlayer(supabase, id);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
