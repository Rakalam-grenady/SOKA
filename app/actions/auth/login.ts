'use server';

import { createClient } from '@/lib/supabase/server';
import { login } from '@/lib/services/auth.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { LoginCredentials } from '@/lib/types/user';

export async function loginAction(
  credentials: LoginCredentials
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    await login(supabase, credentials);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN_ERROR',
    };
  }
}
