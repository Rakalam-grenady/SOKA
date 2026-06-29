'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { TournamentConfig, FraisInscriptionConfig } from '@/lib/types/tournament';
import { TOURNAMENT_CONFIG_KEYS } from '@/lib/constants/tournament';
import { validateConfigData } from '@/lib/utils/validation';
import { DatabaseError, NotFoundError } from '@/lib/utils/errors';

/**
 * Tournament configuration service
 */

export async function getConfig(
  supabase: SupabaseClient,
  key: string
): Promise<TournamentConfig> {
  try {
    const { data, error } = await supabase
      .from('system_config')
      .select('*')
      .eq('key', key)
      .single();

    if (error || !data) {
      throw new NotFoundError(`Configuration key: ${key}`);
    }

    return data;
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    throw new DatabaseError('Failed to fetch configuration');
  }
}

export async function getAllConfig(supabase: SupabaseClient): Promise<TournamentConfig[]> {
  try {
    const { data, error } = await supabase.from('system_config').select('*');

    if (error) {
      throw new DatabaseError(`Failed to fetch configurations: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    if (error instanceof DatabaseError) throw error;
    throw new DatabaseError('Failed to fetch configurations');
  }
}

export async function updateConfig(
  supabase: SupabaseClient,
  key: string,
  value: Record<string, unknown>
): Promise<TournamentConfig> {
  try {
    // Verify key exists first
    await getConfig(supabase, key);

    const { data, error } = await supabase
      .from('system_config')
      .update({
        value,
        updated_at: new Date().toISOString(),
      })
      .eq('key', key)
      .select()
      .single();

    if (error) {
      throw new DatabaseError(`Failed to update configuration: ${error.message}`);
    }

    return data;
  } catch (error) {
    if (error instanceof DatabaseError || error instanceof NotFoundError) throw error;
    throw new DatabaseError('Failed to update configuration');
  }
}

/**
 * Specific config getter/setter for registration fees
 */

export async function getFraisInscription(
  supabase: SupabaseClient
): Promise<FraisInscriptionConfig> {
  try {
    const config = await getConfig(supabase, TOURNAMENT_CONFIG_KEYS.FRAIS_INSCRIPTION);
    return config.value as FraisInscriptionConfig;
  } catch (error) {
    throw error;
  }
}

export async function updateFraisInscription(
  supabase: SupabaseClient,
  fraisData: FraisInscriptionConfig
): Promise<FraisInscriptionConfig> {
  try {
    // Validate data
    validateConfigData({ frais_inscription: fraisData.montant });

    const updated = await updateConfig(
      supabase,
      TOURNAMENT_CONFIG_KEYS.FRAIS_INSCRIPTION,
      fraisData as Record<string, unknown>
    );

    return updated.value as FraisInscriptionConfig;
  } catch (error) {
    throw error;
  }
}
