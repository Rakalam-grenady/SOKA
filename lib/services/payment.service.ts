'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Paiement, CreatePaiementInput } from '@/lib/types/payment';
import type { Team } from '@/lib/types/team';
import { DatabaseError, NotFoundError } from '@/lib/utils/errors';

export async function getPaymentsByTeam(
  supabase: SupabaseClient,
  teamId: string
): Promise<Paiement[]> {
  try {
    const { data, error } = await supabase
      .from('paiements')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new DatabaseError(`Failed to fetch payments: ${error.message}`);
    }

    return data || [];
  } catch (error) {
    if (error instanceof DatabaseError) throw error;
    throw new DatabaseError('Failed to fetch payments');
  }
}

export async function createPayment(
  supabase: SupabaseClient,
  input: CreatePaiementInput
): Promise<Paiement> {
  try {
    const { data, error } = await supabase
      .from('paiements')
      .insert([input])
      .select()
      .single();

    if (error) {
      throw new DatabaseError(`Failed to create payment: ${error.message}`);
    }

    return data;
  } catch (error) {
    if (error instanceof DatabaseError) throw error;
    throw new DatabaseError('Failed to create payment');
  }
}

export async function syncTeamPaymentTotals(
  supabase: SupabaseClient,
  teamId: string
): Promise<Team> {
  try {
    const { data: team, error: teamError } = await supabase
      .from('teams')
      .select('*')
      .eq('id', teamId)
      .single();

    if (teamError || !team) {
      throw new NotFoundError('Team');
    }

    const { data: payments, error: paymentsError } = await supabase
      .from('paiements')
      .select('montant')
      .eq('team_id', teamId);

    if (paymentsError) {
      throw new DatabaseError(`Failed to fetch payments: ${paymentsError.message}`);
    }

    const montantPaye = (payments || []).reduce(
      (sum, payment) => sum + (payment.montant ?? 0),
      0
    );

    const statut_paiement = montantPaye >= team.frais_inscription
      ? 'paye'
      : montantPaye > 0
        ? 'en_cours'
        : 'non_paye';


    const { data: updatedTeam, error: updateError } = await supabase
      .from('teams')
      .update({ montant_paye: montantPaye, statut_paiement })
      .eq('id', teamId)
      .select()
      .single();

    if (updateError || !updatedTeam) {
      throw new DatabaseError(`Failed to sync team payment totals: ${updateError?.message}`);
    }

    return updatedTeam;
  } catch (error) {
    if (error instanceof DatabaseError || error instanceof NotFoundError) throw error;
    throw new DatabaseError('Failed to sync team payment totals');
  }
}
