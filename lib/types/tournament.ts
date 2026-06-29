/**
 * Tournament configuration types
 */

export type TournamentConfig = {
  key: string;
  value: Record<string, unknown>;
  updated_at: string;
};

export type FraisInscriptionConfig = {
  montant: number;
  devise: string;
  actif: boolean;
};

export type TournamentStatus =
  | 'setup'
  | 'format_validated'
  | 'pools_generated'
  | 'pools_validated'
  | 'group_stage'
  | 'group_finished'
  | 'knockout'
  | 'finished';

export type TournamentState = {
  id: string;
  created_at: string;
  updated_at: string;
  singleton_key: boolean;
  status: TournamentStatus;
  format_validated: boolean;
  pools_generated: boolean;
  pools_validated: boolean;
  group_matches_generated: boolean;
  group_stage_finished: boolean;
  knockout_generated: boolean;
  selected_format_id: string | null;
};

export type TournamentFormat = {
  id: string;
  created_at: string;
  nb_teams: number;
  nb_pools: number;
  distribution: number[];
  qualified_total: number;
  qualified_per_pool: number;
  best_second_count: number;
  best_third_count: number;
  knockout_label: string;
  is_recommended: boolean;
  is_selected: boolean;
};

export type TournamentFormatInput = Omit<
  TournamentFormat,
  'id' | 'created_at' | 'is_selected'
> & {
  id?: string;
};

export type Pool = {
  id: string;
  created_at: string;
  nom: string;
  position: number;
  expected_teams_count: number;
  is_validated: boolean;
};

export type PoolTeam = {
  id: string;
  created_at: string;
  pool_id: string;
  team_id: string;
  position: number;
};

export type MatchPhase =
  | 'poule'
  | 'barrage'
  | 'huitieme'
  | 'quart'
  | 'demi'
  | 'finale'
  | 'troisieme_place';

export type MatchStatus = 'a_venir' | 'en_cours' | 'termine' | 'annule';

export type Match = {
  id: string;
  created_at: string;
  phase: MatchPhase;
  pool_id: string | null;
  team_a_id: string | null;
  team_b_id: string | null;
  score_a: number | null;
  score_b: number | null;
  penalty_score_a?: number | null;
  penalty_score_b?: number | null;
  winner_team_id: string | null;
  statut: MatchStatus;
  ordre_match: number;
  leg: 1 | 2;
  slot: string | null;
  next_match_id: string | null;
  next_match_slot: string | null;
  started_at: string | null;
  finished_at: string | null;
};
