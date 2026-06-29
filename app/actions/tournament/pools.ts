'use server';

import { createClient } from '@/lib/supabase/server';
import {
  assignTeamToPool,
  generatePools,
  getPoolsOverview,
  unlockPools,
  unassignTeamFromPool,
  validatePools,
  type PoolsOverview,
} from '@/lib/services/tournament-pools.service';
import type { ApiResponse } from '@/lib/types/common';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export async function getPoolsOverviewAction(): Promise<ApiResponse<PoolsOverview>> {
  try {
    const supabase = await createClient();
    const overview = await getPoolsOverview(supabase);

    return { success: true, data: overview };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function generatePoolsAction(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await generatePools(supabase);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function assignTeamToPoolAction(
  teamId: string,
  poolId: string
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await assignTeamToPool(supabase, teamId, poolId);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function unassignTeamFromPoolAction(teamId: string): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await unassignTeamFromPool(supabase, teamId);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function validatePoolsAction(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await validatePools(supabase);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function unlockPoolsAction(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await unlockPools(supabase);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
