/**
 * Payment types
 */

export type Paiement = {
  id: string;
  team_id: string;
  montant: number;
  mode: 'espece' | 'virement' | 'cheque' | 'autre';
  date: string;
  admin_id: string | null;
  created_at: string;
};

export type CreatePaiementInput = Omit<Paiement, 'id' | 'date' | 'created_at'>;
