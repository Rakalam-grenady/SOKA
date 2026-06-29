'use server';

import { createClient } from '@/lib/supabase/server';
import { updatePlayer } from '@/lib/services/player.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { UpdatePlayerInput } from '@/lib/types/player';

export async function updatePlayerAction(
  id: string,
  input: UpdatePlayerInput
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await updatePlayer(supabase, id, input);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
