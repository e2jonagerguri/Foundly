import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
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

/**
 * Phones: an email link (password reset) opens foundly://reset-password#access_token=…&refresh_token=…&type=recovery.
 * The browser does this by itself on the web; in the app we read the link and start the session from it.
 */
async function openAuthLink(url: string | null) {
  if (!url || !supabase) return;
  const params = new URLSearchParams(`${url.split('#')[1] ?? ''}&${url.split('?')[1]?.split('#')[0] ?? ''}`);
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  const code = params.get('code');
  if (params.get('type') === 'recovery') recovery = true;
  try {
    if (access_token && refresh_token) await supabase.auth.setSession({ access_token, refresh_token });
    else if (code) await supabase.auth.exchangeCodeForSession(code);
  } catch {
    // an expired or used link: the reset page shows "link expired"
  }
}

if (supabase && Platform.OS !== 'web') {
  Linking.getInitialURL().then(openAuthLink);
  Linking.addEventListener('url', ({ url }) => openAuthLink(url));
}
