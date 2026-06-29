'use server';

import { createClient } from '@/lib/supabase/server';
import { createPlayer } from '@/lib/services/player.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { CreatePlayerInput } from '@/lib/types/player';

export async function createPlayerAction(
  input: CreatePlayerInput
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await createPlayer(supabase, input);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
