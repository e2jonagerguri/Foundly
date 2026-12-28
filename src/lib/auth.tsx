import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { DEMO_ADMIN_ID, DEMO_USER_ID, demo } from './demo-store';
import { supabase } from './supabase';
import type { Profile } from './types';
import { t } from './i18n';
import { friendly, setAdminNow } from './errors';
import { TERMS_VERSION } from './legal';
import { getPrefs, subscribePrefs } from './prefs';

/** Saves the app language on the account (user_metadata.lang), so Supabase's emails use it. */
async function syncEmailLanguage() {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  if (data.session && data.session.user.user_metadata?.lang !== getPrefs().lang) await supabase.auth.updateUser({ data: { lang: getPrefs().lang } });
}

type AuthContextValue = {
  ready: boolean;
  profile: Profile | null;
  /** Returns an error message in Albanian, or null on success. */
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (input: { fullName: string; email: string; password: string; city: string }) => Promise<string | null>;
  /** `local` (default) signs out this browser or phone; `global` signs out every device. */
  signOut: (scope?: 'local' | 'global') => Promise<void>;
  /** Reads the profile again after it was changed (Settings). */
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const BLOCKED = t('Llogaria jote është bllokuar. Kontakto ekipin e Foundly.');

function translate(message: string): string {
  if (/invalid login/i.test(message)) return t('Email-i ose fjalëkalimi është i gabuar.');
  if (/already registered/i.test(message)) return t('Ky email është i regjistruar tashmë.');
  if (/password/i.test(message)) return t('Fjalëkalimi duhet të ketë të paktën 8 shkronja.');
  if (/email not confirmed/i.test(message)) return t('Konfirmo email-in tënd para se të hysh. Shiko kutinë postare.');
  return friendly(message);
}

/** Demo build only (no Supabase keys): `?as=user` or `?as=admin` opens a page already signed in, so each screen can be checked by URL. */
function demoProfileFromUrl(): Profile | null {
  if (supabase || typeof window === 'undefined' || !window.location) return null;
  const as = new URLSearchParams(window.location.search).get('as');
  const id = as === 'admin' ? DEMO_ADMIN_ID : as === 'user' ? DEMO_USER_ID : null;
  return id ? (demo.profiles.find((p) => p.id === id) ?? null) : null;
}

async function loadProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  // my_profile(): your own full row (others' role/block status are not readable)
  const { data, error } = await supabase.rpc('my_profile');
  if (error) {
    // before the 20261215120000_security.sql migration: the old direct read still works
    const old = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    return (old.data as Profile | null) ?? null;
  }
  return ((data as Profile[] | null)?.[0] as Profile | undefined) ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!supabase);
  const [profile, setProfile] = useState<Profile | null>(demoProfileFromUrl);
  setAdminNow(profile?.role === 'admin'); // error texts: details only for admins

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) setProfile(await loadProfile(data.session.user.id));
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setProfile(null);
      else {
        loadProfile(session.user.id).then(setProfile);
        // later, not inside this callback: Supabase calls made here can hang
        if (session.user.user_metadata?.lang !== getPrefs().lang) setTimeout(syncEmailLanguage, 0);
      }
    });
    // the emails Supabase sends (password reset and so on) come in the language the person uses in the app
    let lang = getPrefs().lang;
    const stop = subscribePrefs(() => {
      if (getPrefs().lang !== lang) {
        lang = getPrefs().lang;
        syncEmailLanguage();
      }
    });
    return () => {
      sub.subscription.unsubscribe();
      stop();
    };
  }, []);

  const value: AuthContextValue = {
    ready,
    profile,
    async signIn(email, password) {
      if (!email.trim() || !password) return t('Plotëso email-in dhe fjalëkalimin.');
      if (!supabase) {
        // Demo: any email works; an email containing "admin" opens the admin account.
        const id = email.toLowerCase().includes('admin') ? DEMO_ADMIN_ID : DEMO_USER_ID;
        setProfile(demo.profiles.find((p) => p.id === id) ?? null);
        return null;
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return translate(error.message);
      const p = await loadProfile(data.user.id);
      if (p?.is_blocked) {
        await supabase.auth.signOut();
        return BLOCKED;
      }
      setProfile(p);
      return null;
    },
    async signUp({ fullName, email, password, city }) {
      if (!fullName.trim() || !email.trim()) return t('Plotëso emrin dhe email-in.');
      if (password.length < 8) return t('Fjalëkalimi duhet të ketë të paktën 8 shkronja.');
      if (!supabase) {
        setProfile(demo.profiles.find((p) => p.id === DEMO_USER_ID) ?? null);
        return null;
      }
      // Role is never sent from the app: the database always creates 'user' accounts.
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim(), city, terms_version: TERMS_VERSION, lang: getPrefs().lang } },
      });
      return error ? translate(error.message) : null;
    },
    async refreshProfile() {
      if (!profile) return;
      if (!supabase) {
        setProfile({ ...(demo.profiles.find((p) => p.id === profile.id) ?? profile) });
        return;
      }
      setProfile(await loadProfile(profile.id));
    },
    async signOut(scope = 'local') {
      if (supabase) await supabase.auth.signOut({ scope });
      setProfile(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error(t('useAuth must be used inside <AuthProvider>'));
  return ctx;
}
