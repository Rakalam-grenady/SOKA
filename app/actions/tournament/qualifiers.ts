'use server';

import { createClient } from '@/lib/supabase/server';
import {
  getQualifiersOverview,
  type QualifiersOverview,
} from '@/lib/services/tournament-qualifiers.service';
import type { ApiResponse } from '@/lib/types/common';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export async function getQualifiersOverviewAction(): Promise<ApiResponse<QualifiersOverview>> {
  try {
    const supabase = await createClient();
    const overview = await getQualifiersOverview(supabase);

    return { success: true, data: overview };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
