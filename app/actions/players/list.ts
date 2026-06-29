'use server';

import { createClient } from '@/lib/supabase/server';
import { getPlayersByTeam } from '@/lib/services/player.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { Player } from '@/lib/types/player';

export async function listPlayersAction(
  teamId: string
): Promise<ApiResponse<Player[]>> {
  try {
    const supabase = await createClient();
    const players = await getPlayersByTeam(supabase, teamId);
    return { success: true, data: players };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
