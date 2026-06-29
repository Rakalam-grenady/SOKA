'use server';

import { createClient } from '@/lib/supabase/server';
import { createPayment, syncTeamPaymentTotals } from '@/lib/services/payment.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { CreatePaiementInput } from '@/lib/types/payment';

export async function createPaymentAction(
  input: CreatePaiementInput
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await createPayment(supabase, input);
    await syncTeamPaymentTotals(supabase, input.team_id);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
