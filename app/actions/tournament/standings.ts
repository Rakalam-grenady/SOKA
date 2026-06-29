'use server';

import { createClient } from '@/lib/supabase/server';
import {
  getStandingsOverview,
  type StandingsOverview,
} from '@/lib/services/tournament-standings.service';
import type { ApiResponse } from '@/lib/types/common';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export async function getStandingsOverviewAction(): Promise<ApiResponse<StandingsOverview>> {
  try {
    const supabase = await createClient();
    const overview = await getStandingsOverview(supabase);

    return { success: true, data: overview };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
