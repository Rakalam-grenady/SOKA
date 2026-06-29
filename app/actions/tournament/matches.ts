'use server';

import { createClient } from '@/lib/supabase/server';
import {
  finishMatch,
  generateGroupMatches,
  getMatchesOverview,
  resetGroupMatches,
  startMatch,
  type MatchesOverview,
} from '@/lib/services/tournament-matches.service';
import type { ApiResponse } from '@/lib/types/common';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export async function getMatchesOverviewAction(): Promise<ApiResponse<MatchesOverview>> {
  try {
    const supabase = await createClient();
    const overview = await getMatchesOverview(supabase);

    return { success: true, data: overview };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function generateGroupMatchesAction(
  roundTrip: boolean
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await generateGroupMatches(supabase, roundTrip);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function resetGroupMatchesAction(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await resetGroupMatches(supabase);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function startMatchAction(matchId: string): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await startMatch(supabase, matchId);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function finishMatchAction(
  matchId: string,
  scoreA: number,
  scoreB: number,
  penaltyScoreA?: number,
  penaltyScoreB?: number
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await finishMatch(supabase, matchId, scoreA, scoreB, penaltyScoreA, penaltyScoreB);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
