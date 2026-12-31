import { createClient } from '@supabase/supabase-js';

// Public client config (safe to bundle in browser — all tables are protected by Supabase RLS).
// Environment variables always take precedence when configured in Vercel or local .env.
const DEFAULT_SUPABASE_URL = 'https://vukurbkpdmdfmppclloz.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mjExQGcANpdJGMGai8PKrw_WU3lR0MK';

const envUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const envKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

const supabaseUrl = envUrl.startsWith('http') ? envUrl : DEFAULT_SUPABASE_URL;
const supabasePublishableKey = envKey || DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
