import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { ACCENTS, type AccentKey } from '@/theme';

/** Personal settings kept on this device (Settings → Pamja / Gjuha). */
export type Prefs = {
  theme: 'light' | 'dark' | 'system';
  accent: AccentKey;
  lang: 'sq' | 'en';
};

const KEY = 'foundly.prefs';
const DEFAULTS: Prefs = { theme: 'light', accent: 'teal', lang: 'sq' };
const web = Platform.OS === 'web' && typeof window !== 'undefined';

function parse(raw: string | null): Prefs {
  try {
    const p = { ...DEFAULTS, ...(raw ? (JSON.parse(raw) as Partial<Prefs>) : {}) };
    if (!(p.accent in ACCENTS)) p.accent = 'teal'; // a colour that was removed (e.g. the old terracotta)
    return p;
  } catch {
    return DEFAULTS;
  }
}

// Web reads synchronously, so the first paint already has the right theme and language.
let current: Prefs = web ? parse(window.localStorage.getItem(KEY)) : DEFAULTS;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (!web) {
  AsyncStorage.getItem(KEY).then((raw) => {
    current = parse(raw);
    emit();
  });
}

export function getPrefs(): Prefs {
  return current;
}

export function setPrefs(patch: Partial<Prefs>) {
  current = { ...current, ...patch };
  const raw = JSON.stringify(current);
  if (web) window.localStorage.setItem(KEY, raw);
  else AsyncStorage.setItem(KEY, raw);
  emit();
}

export function subscribePrefs(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribePrefs, getPrefs, getPrefs);
}
