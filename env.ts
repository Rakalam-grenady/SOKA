import { z, ZodError } from 'zod';

/**
 * Environment variables validation
 * This ensures all required env vars are present and correctly typed at runtime
 */

const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('Invalid Supabase URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'Supabase anon key is required'),
  // Add more env vars as needed
});

type Env = z.infer<typeof EnvSchema>;

/**
 * Parse and validate environment variables
 */
function validateEnv(): Env {
  try {
    return EnvSchema.parse(process.env);
  } catch (error) {
    if (error instanceof ZodError) {
      const missing = error.issues
        .map((err) => `${err.path.join('.')}: ${err.message}`)
        .join('\n');

      throw new Error(
        `Invalid environment variables:\n${missing}\n\nPlease check your .env.local file`
      );
    }
    throw error;
  }
}

/**
 * Export validated environment variables
 */
export const env = validateEnv();

/**
 * Type-safe environment accessor
 */
export function getEnv(): Env {
  return env;
}
