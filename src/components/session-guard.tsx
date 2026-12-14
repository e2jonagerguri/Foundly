import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Clock, ShieldCheck } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Modal, Platform, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { useAuth } from '@/lib/auth';
import { colors, font, panel } from '@/theme';

/** Signed in, but nothing touched for this long: sign out on this device. */
export const IDLE_MINUTES = 15;
const IDLE_MS = IDLE_MINUTES * 60_000;
/** Ask "are you still there?" this long before signing out. */
const WARN_MS = 60_000;
const KEY = 'foundly.lastActive';

// Web: localStorage is shared by every open tab, so activity in one tab keeps the others signed in.
const web = Platform.OS === 'web' && typeof window !== 'undefined';
const readLast = async (): Promise<number | null> => {
  const v = web ? window.localStorage.getItem(KEY) : await AsyncStorage.getItem(KEY);
  return v ? Number(v) : null;
};
const writeLast = (t: number) => (web ? window.localStorage.setItem(KEY, String(t)) : AsyncStorage.setItem(KEY, String(t)));
const clearLast = () => (web ? window.localStorage.removeItem(KEY) : AsyncStorage.removeItem(KEY));

/**
 * Signs the user out after IDLE_MINUTES without any click, key, scroll or touch,
 * also when the tab or app was closed and opened again later. A minute before,
 * it asks whether to stay signed in. Supabase itself keeps renewing the access token while active.
 */
export function SessionGuard({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const signedIn = !!profile;
  const last = useRef(0); // set on sign-in (see below)
  const lastWrite = useRef(0);
  const [left, setLeft] = useState<number | null>(null); // seconds left while warning
  // Web: the page was opened with the browser's Back or Forward button (e.g. landing page -> Forward -> app)
  const [returned, setReturned] = useState(() => {
    if (!web || typeof performance === 'undefined') return false;
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return nav?.type === 'back_forward';
  });

  const expire = useCallback(async () => {
    setLeft(null);
    await clearLast();
    await signOut('local');
    router.replace('/login?expired=1');
  }, [signOut]);

  const bump = useCallback(() => {
    const t = Date.now();
    last.current = t;
    if (t - lastWrite.current > 5_000) {
      lastWrite.current = t;
      writeLast(t);
    }
  }, []);

  // On sign-in or app start: was the last activity too long ago?
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    readLast().then((t) => {
      if (cancelled) return;
      if (t && Date.now() - t > IDLE_MS) expire();
      else bump();
    });
    return () => {
      cancelled = true;
    };
  }, [signedIn, expire, bump]);

  // Listen for activity (web) and for the app coming back to the front (phones).
  useEffect(() => {
    if (!signedIn) return;
    const offs: (() => void)[] = [];
    if (web) {
      const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove'];
      const on = () => {
        if (left === null) bump();
      };
      events.forEach((e) => window.addEventListener(e, on, { passive: true }));
      offs.push(() => events.forEach((e) => window.removeEventListener(e, on)));
    }
    const sub = AppState.addEventListener('change', async (state) => {
      if (state !== 'active') return writeLast(last.current);
      const t = (await readLast()) ?? last.current;
      if (Date.now() - t > IDLE_MS) expire();
    });
    offs.push(() => sub.remove());
    return () => offs.forEach((f) => f());
  }, [signedIn, bump, expire, left]);

  // Check every few seconds; another tab's activity counts too.
  useEffect(() => {
    if (!signedIn) return;
    const id = setInterval(async () => {
      if (!last.current) return; // still reading the stored time
      const stored = (await readLast()) ?? 0;
      const t = Math.max(last.current, stored);
      const idle = Date.now() - t;
      if (idle >= IDLE_MS) return expire();
      if (idle >= IDLE_MS - WARN_MS) setLeft(Math.ceil((IDLE_MS - idle) / 1000));
      else setLeft(null);
    }, 1_000);
    return () => clearInterval(id);
  }, [signedIn, expire]);

  // a page restored from the browser's back/forward cache
  useEffect(() => {
    if (!web) return;
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setReturned(true);
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const leave = async () => {
    setReturned(false);
    await clearLast();
    await signOut('local');
    router.replace('/login');
  };

  const stay = () => {
    setLeft(null);
    setReturned(false);
    lastWrite.current = 0;
    bump();
  };

  return (
    <View style={{ flex: 1 }} onStartShouldSetResponderCapture={() => (bump(), false)}>
      {children}
      {signedIn && returned && left === null && (
        <Modal transparent visible animationType="none" onRequestClose={stay}>
          <View style={styles.backdrop}>
            <View style={styles.card} role="alertdialog" aria-labelledby="return-title">
              <View style={styles.icon}>
                <ShieldCheck size={24} color={colors.primary} />
              </View>
              <Text nativeID="return-title" style={styles.title}>
                Mirë se u ktheve
              </Text>
              <Text style={styles.text}>
                Je ende i kyçur si {profile?.full_name}. Nëse nuk je ti, ose po përdor një kompjuter të përbashkët, dil nga llogaria.
              </Text>
              <View style={styles.actions}>
                <Button small variant="secondary" label="Dil nga llogaria" onPress={leave} />
                <Button small label={`Vazhdo si ${profile?.full_name.split(' ')[0] ?? ''}`} onPress={stay} />
              </View>
            </View>
          </View>
        </Modal>
      )}
      {signedIn && left !== null && (
        <Modal transparent visible animationType="none" onRequestClose={stay}>
          <View style={styles.backdrop}>
            <View style={styles.card} role="alertdialog" aria-labelledby="idle-title">
              <View style={styles.icon}>
                <Clock size={24} color={colors.primary} />
              </View>
              <Text nativeID="idle-title" style={styles.title}>
                A je ende këtu?
              </Text>
              <Text style={styles.text}>
                Për sigurinë e llogarisë, del automatikisht pas {IDLE_MINUTES} minutash pa aktivitet. Do të dalësh pas {left ?? 0} sekondash.
              </Text>
              <View style={styles.actions}>
                <Button small variant="secondary" label="Dil tani" onPress={expire} />
                <Button small label="Qëndro i kyçur" onPress={stay} />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(43,47,54,0.35)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { ...panel, width: '100%', maxWidth: 420, padding: 24, gap: 10, borderRadius: 24 },
  icon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 21, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  text: { fontSize: 15, lineHeight: 22, fontFamily: font.regular, color: colors.text },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
});
