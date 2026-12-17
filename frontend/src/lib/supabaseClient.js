import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  || import.meta.env.VITE_SUPABASE_ANON_KEY
  || ''
).trim();

const hasValidUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl)
  || (supabaseUrl.startsWith('http') && !supabaseUrl.includes('your-project-ref'));

const hasValidKey = Boolean(supabaseKey)
  && !supabaseKey.includes('your-supabase')
  && !supabaseKey.includes('your-supabase-publishable');

export const isSupabaseConfigured = Boolean(hasValidUrl && hasValidKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'ngo_supabase_auth'
      }
    })
  : null;
