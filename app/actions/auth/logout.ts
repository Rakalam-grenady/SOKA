'use server';

import { createClient } from '@/lib/supabase/server';
import { ROUTES } from '@/lib/constants/routes';
import { redirect } from 'next/navigation';

/**
 * Logout action
 */
export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(ROUTES.LOGIN);
}
