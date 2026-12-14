import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Placeholder database schema type for Stage 2 Part 1.
 * Will be replaced with generated Supabase types once tables are added.
 */
export type Database = Record<string, never>;

interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
}

export function readSupabaseEnv(): SupabaseEnvConfig {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

  const missing: string[] = [];
  if (!url) {
    missing.push('VITE_SUPABASE_URL');
  }
  if (!publishableKey) {
    missing.push('VITE_SUPABASE_PUBLISHABLE_KEY');
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required Supabase environment variable(s): ${missing.join(', ')}. ` +
        'Copy .env.example to .env.local and fill in values from `npx supabase status` (local) ' +
        'or the clixhora-dev Supabase dashboard (online). See docs/SUPABASE.md.',
    );
  }

  return {
    url: url!,
    publishableKey: publishableKey!,
  };
}

export function createSupabaseBrowserClient(): SupabaseClient<Database> {
  const { url, publishableKey } = readSupabaseEnv();
  return createClient<Database>(url, publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export const supabase = createSupabaseBrowserClient();
