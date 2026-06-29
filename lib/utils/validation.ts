import { z } from 'zod';
import { VALIDATION, TOURNAMENT_STATUS } from '@/lib/constants';

/**
 * Validation schemas using Zod
 */

export const TeamSchema = z.object({
  nom: z
    .string()
    .min(VALIDATION.TEAM_NAME_MIN, 'Team name is required')
    .max(VALIDATION.TEAM_NAME_MAX, 'Team name must be less than 100 characters'),
  statut_paiement: z.enum(['paye', 'en_cours', 'non_paye']).default('non_paye'),
  montant_paye: z
    .number()
    .min(VALIDATION.MIN_AMOUNT, 'Amount must be positive')
    .max(VALIDATION.MAX_AMOUNT),
  frais_inscription: z
    .number()
    .min(VALIDATION.MIN_AMOUNT)
    .max(VALIDATION.MAX_AMOUNT),
});

export const CreateTeamSchema = TeamSchema.omit({});

export const UpdateTeamSchema = TeamSchema.partial();

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const ConfigSchema = z.object({
  frais_inscription: z
    .number()
    .min(0, 'Frais must be positive')
    .max(999999999),
});

/**
 * Type inference from schemas
 */

export type ValidatedTeam = z.infer<typeof TeamSchema>;
export type ValidatedLogin = z.infer<typeof LoginSchema>;
export type ValidatedConfig = z.infer<typeof ConfigSchema>;

/**
 * Validation helper functions
 */

export function validateTeamData(data: unknown) {
  return TeamSchema.parse(data);
}

export function validateLoginData(data: unknown) {
  return LoginSchema.parse(data);
}

export function validateConfigData(data: unknown) {
  return ConfigSchema.parse(data);
}

/**
 * Safe validation (returns result object)
 */

export function safeValidateTeam(data: unknown) {
  return TeamSchema.safeParse(data);
}

export function safeValidateLogin(data: unknown) {
  return LoginSchema.safeParse(data);
}

export function safeValidateConfig(data: unknown) {
  return ConfigSchema.safeParse(data);
}
