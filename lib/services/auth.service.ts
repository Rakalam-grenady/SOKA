'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { LoginCredentials } from '@/lib/types/user';
import { AuthenticationError, DatabaseError } from '@/lib/utils/errors';

export async function login(
  supabase: SupabaseClient,
  credentials: LoginCredentials
) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) {
      throw new AuthenticationError('Email ou mot de passe incorrect');
    }

    return data;
  } catch (error) {
    if (error instanceof AuthenticationError) throw error;
    throw new DatabaseError('Impossible de se connecter');
  }
}
