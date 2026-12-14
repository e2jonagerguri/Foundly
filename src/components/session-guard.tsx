import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Avatar } from '@/components/avatar';
import { Dialog } from '@/components/dialog';
import { useAuth } from '@/lib/auth';
import { colors, font } from '@/theme';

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

  const first = profile?.full_name.split(' ')[0] ?? '';

  return (
    <View style={{ flex: 1 }} onStartShouldSetResponderCapture={() => (bump(), false)}>
      {children}
      {signedIn && returned && left === null && (
        <Dialog
          visual={
            <View>
              <Avatar name={profile.full_name} size={72} />
              <View style={styles.badge}>
                <ShieldCheck size={16} color={colors.onPrimary} />
              </View>
            </View>
          }
          title={`Mirë se u ktheve, ${first}`}
          primary={{ label: `Vazhdo si ${first}`, onPress: stay }}
          secondary={{ label: 'Nuk jam unë, dil', onPress: leave }}
          onDismiss={stay}>
          Je ende i kyçur në këtë pajisje. Nëse kompjuteri është i përbashkët, dil nga llogaria.
        </Dialog>
      )}
      {signedIn && left !== null && (
        <Dialog
          visual={<Countdown seconds={left} total={WARN_MS / 1000} />}
          title="A je ende këtu?"
          primary={{ label: 'Qëndro i kyçur', onPress: stay }}
          secondary={{ label: 'Dil tani', onPress: expire }}
          onDismiss={stay}>
          Për sigurinë e llogarisë, dalim automatikisht pas {IDLE_MINUTES} minutash pa aktivitet.
        </Dialog>
      )}
    </View>
  );
}

/** A ring that empties as the seconds run out, with the number in the middle. */
function Countdown({ seconds, total }: { seconds: number; total: number }) {
  const size = 76;
  const r = 32;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, seconds / total));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} aria-label={`${seconds} sekonda`}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.primaryLight} strokeWidth={6} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.primary}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - frac)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={styles.count}>{seconds}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: colors.card,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { fontSize: 24, fontFamily: font.medium, letterSpacing: -0.5, color: colors.text },
});
