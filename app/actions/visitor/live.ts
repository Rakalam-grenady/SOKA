'use server';

import { createClient } from '@/lib/supabase/server';
import type { ApiResponse } from '@/lib/types/common';
import type { Player } from '@/lib/types/player';
import type { Team } from '@/lib/types/team';
import type { Match, Pool } from '@/lib/types/tournament';
import { getErrorMessage, isAppError } from '@/lib/utils/errors';

export type VisitorLiveMatch = (Match & {
  pool: Pool | null;
  team_a: Team | null;
  team_b: Team | null;
  players_a: Player[];
  players_b: Player[];
}) | null;

export async function getVisitorLiveMatchAction(): Promise<ApiResponse<VisitorLiveMatch>> {
  try {
    const supabase = await createClient();
    const { data: match, error: matchError } = await supabase
      .from('matches')
      .select('*, pool:pools(*), team_a:teams!matches_team_a_id_fkey(*), team_b:teams!matches_team_b_id_fkey(*)')
      .eq('statut', 'en_cours')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (matchError) {
      throw new Error(matchError.message);
    }

    if (!match) {
      return { success: true, data: null };
    }

    const teamIds = [match.team_a_id, match.team_b_id].filter((teamId): teamId is string => Boolean(teamId));
    const { data: players, error: playersError } = await supabase
      .from('players')
      .select('*')
      .in('team_id', teamIds)
      .order('created_at', { ascending: true });

    if (playersError) {
      throw new Error(playersError.message);
    }

    const allPlayers = (players ?? []) as Player[];

    return {
      success: true,
      data: {
        ...(match as Match & { pool: Pool | null; team_a: Team | null; team_b: Team | null }),
        players_a: allPlayers.filter((player) => player.team_id === match.team_a_id),
        players_b: allPlayers.filter((player) => player.team_id === match.team_b_id),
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
