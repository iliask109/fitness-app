import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** null when the app runs in local demo mode (no Supabase keys configured). */
export const supabase: SupabaseClient | null =
  url && key && !url.includes('YOUR-PROJECT') ? createClient(url, key) : null;

/**
 * Personal local mode (VITE_LOCAL_MODE=1, no Supabase): one person, data only on this device,
 * no sign-in, no admin. Without the flag, no Supabase = the demo mode used for trying the app out.
 */
export const isLocal = supabase === null && import.meta.env.VITE_LOCAL_MODE === '1';
export const isDemo = supabase === null && !isLocal;
