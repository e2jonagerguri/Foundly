import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Supabase client. When the two EXPO_PUBLIC_SUPABASE_* variables are missing
 * (e.g. before the Supabase project exists) the app runs in demo mode with
 * sample data kept in memory – see demo-store.ts.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          storage: Platform.OS === 'web' ? undefined : AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: Platform.OS === 'web',
        },
      })
    : null;

export const isDemo = supabase === null;

// A password can be set without the old one only when the page was opened from the email's reset link,
// not just because someone is signed in (an unattended laptop must not be enough).
const startUrl = Platform.OS === 'web' && typeof window !== 'undefined' && window.location ? `${window.location.hash} ${window.location.search}` : '';
let recovery = /type=recovery/.test(startUrl);
supabase?.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') recovery = true;
});
export const cameFromRecoveryLink = () => recovery;
