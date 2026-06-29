'use server';

import { createClient } from '@/lib/supabase/server';
import {
  generateBracket,
  getBracketOverview,
  reorganizeBracketRound,
  resetBracket,
  type BracketOverview,
} from '@/lib/services/tournament-bracket.service';
import type { ApiResponse } from '@/lib/types/common';
import type { MatchPhase } from '@/lib/types/tournament';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export async function getBracketOverviewAction(): Promise<ApiResponse<BracketOverview>> {
  try {
    const supabase = await createClient();
    const overview = await getBracketOverview(supabase);

    return { success: true, data: overview };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function generateBracketAction(roundTrip: boolean): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await generateBracket(supabase, roundTrip);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function resetBracketAction(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await resetBracket(supabase);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function reorganizeBracketRoundAction(phase: MatchPhase): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await reorganizeBracketRound(supabase, phase);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
