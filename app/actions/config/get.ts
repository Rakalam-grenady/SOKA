'use server';

import { createClient } from '@/lib/supabase/server';
import {
  getConfig,
  getAllConfig,
  updateConfig,
  getFraisInscription,
  updateFraisInscription,
} from '@/lib/services/tournament.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { TournamentConfig, FraisInscriptionConfig } from '@/lib/types/tournament';
import type { ApiResponse } from '@/lib/types/common';

/**
 * Get specific configuration by key
 */
export async function getConfigAction(
  key: string
): Promise<ApiResponse<TournamentConfig>> {
  try {
    const supabase = await createClient();
    const config = await getConfig(supabase, key);
    return { success: true, data: config };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}

/**
 * Get all configurations
 */
export async function getAllConfigAction(): Promise<ApiResponse<TournamentConfig[]>> {
  try {
    const supabase = await createClient();
    const configs = await getAllConfig(supabase);
    return { success: true, data: configs };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}

/**
 * Update configuration
 */
export async function updateConfigAction(
  key: string,
  value: Record<string, unknown>
): Promise<ApiResponse<TournamentConfig>> {
  try {
    const supabase = await createClient();
    const config = await updateConfig(supabase, key, value);
    return { success: true, data: config };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}

/**
 * Get registration fees
 */
export async function getFraisInscriptionAction(): Promise<
  ApiResponse<FraisInscriptionConfig>
> {
  try {
    const supabase = await createClient();
    const frais = await getFraisInscription(supabase);
    return { success: true, data: frais };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}

/**
 * Update registration fees
 */
export async function updateFraisInscriptionAction(
  fraisData: FraisInscriptionConfig
): Promise<ApiResponse<FraisInscriptionConfig>> {
  try {
    const supabase = await createClient();
    const frais = await updateFraisInscription(supabase, fraisData);
    return { success: true, data: frais };
  } catch (error) {
    const message = getErrorMessage(error);
    const code = isAppError(error) ? error.code : 'UNKNOWN_ERROR';
    return { success: false, error: message, code };
  }
}
