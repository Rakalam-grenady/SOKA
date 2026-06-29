'use server';

import { createClient } from '@/lib/supabase/server';
import {
  getPredictedFormats,
  getSelectedTournamentFormat,
  getTeamCount,
  getTournamentState,
  invalidateTournamentFormat,
  selectTournamentFormat,
} from '@/lib/services/tournament-format.service';
import type { ApiResponse } from '@/lib/types/common';
import type {
  TournamentFormat,
  TournamentFormatInput,
  TournamentState,
} from '@/lib/types/tournament';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export type TournamentFormatOverview = {
  teamCount: number;
  formats: TournamentFormatInput[];
  selectedFormat: TournamentFormat | null;
  state: TournamentState | null;
};

export async function getTournamentFormatOverviewAction(): Promise<
  ApiResponse<TournamentFormatOverview>
> {
  try {
    const supabase = await createClient();
    const teamCount = await getTeamCount(supabase);
    const [selectedFormat, state] = await Promise.all([
      getSelectedTournamentFormat(supabase),
      getTournamentState(supabase),
    ]);

    return {
      success: true,
      data: {
        teamCount,
        formats: getPredictedFormats(teamCount),
        selectedFormat,
        state,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function selectRecommendedTournamentFormatAction(): Promise<
  ApiResponse<TournamentFormat>
> {
  try {
    const supabase = await createClient();
    const teamCount = await getTeamCount(supabase);
    const [format] = getPredictedFormats(teamCount);

    if (!format) {
      return {
        success: false,
        error: 'Aucun format supporte pour ce nombre d equipes.',
        code: 'UNSUPPORTED_FORMAT',
      };
    }

    const selected = await selectTournamentFormat(supabase, format);

    return {
      success: true,
      data: selected,
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}

export async function invalidateTournamentFormatAction(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await invalidateTournamentFormat(supabase);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
