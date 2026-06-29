import type { StatusType } from './common';

/**
 * Team data types
 */

export type Team = {
  id: string;
  nom: string;
  statut_paiement: StatusType;
  montant_paye: number;
  frais_inscription: number;
  created_at: string;
  created_by: string;
  updated_at?: string;
};

export type CreateTeamInput = Omit<Team, 'id' | 'created_at' | 'created_by' | 'updated_at'>;

export type UpdateTeamInput = Partial<CreateTeamInput>;
