'use server';

import { createClient } from '@/lib/supabase/server';
import { getPaymentsByTeam } from '@/lib/services/payment.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { Paiement } from '@/lib/types/payment';

export async function listPaymentsAction(
  teamId: string
): Promise<ApiResponse<Paiement[]>> {
  try {
    const supabase = await createClient();
    const payments = await getPaymentsByTeam(supabase, teamId);
    return { success: true, data: payments };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
