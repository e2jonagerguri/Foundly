import { reloadAppAsync } from 'expo';
import { useSyncExternalStore } from 'react';
import { Appearance, Platform } from 'react-native';

import { ACCENTS, type AccentKey } from '@/theme';

import { getItemSync, setItem } from './device-store';

/** Personal settings kept on this device (Settings → Pamja / Gjuha). */
export type Prefs = {
  theme: 'light' | 'dark' | 'system';
  accent: AccentKey;
  lang: 'sq' | 'en';
};

const KEY = 'foundly.prefs';
const DEFAULTS: Prefs = { theme: 'light', accent: 'teal', lang: 'sq' };

function parse(raw: string | null): Prefs {
  try {
    const p = { ...DEFAULTS, ...(raw ? (JSON.parse(raw) as Partial<Prefs>) : {}) };
    if (!(p.accent in ACCENTS)) p.accent = 'teal'; // a colour that was removed (e.g. the old terracotta)
    return p;
  } catch {
    return DEFAULTS;
  }
}

// Read synchronously (web and phones), so the first paint already has the right theme and language.
let current: Prefs = parse(getItemSync(KEY));
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function getPrefs(): Prefs {
  return current;
}

export function setPrefs(patch: Partial<Prefs>) {
  const before = current;
  current = { ...current, ...patch };
  setItem(KEY, JSON.stringify(current));
  emit();
  // Phones: colours and texts are fixed when the app starts, so a new look or language restarts the screens.
  if (Platform.OS !== 'web' && (before.theme !== current.theme || before.accent !== current.accent || before.lang !== current.lang)) {
    setTimeout(() => reloadAppAsync('Foundly: pamja ose gjuha u ndryshua').catch(() => {}), 250);
  }
}

// Phones on "Si pajisja": follow the phone switching between light and dark.
if (Platform.OS !== 'web') {
  Appearance.addChangeListener(() => {
    if (current.theme === 'system') reloadAppAsync('Foundly: pamja e pajisjes u ndryshua').catch(() => {});
  });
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
