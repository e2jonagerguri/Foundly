import { Platform } from 'react-native';

import { themeVars } from '@/theme';

import { getPrefs, subscribePrefs } from './prefs';

/**
 * Web: writes the colour variables for the chosen theme (light, dark, or follow the system)
 * and accent into one <style> tag. Imported once by the root layout, before the first paint.
 */
function apply() {
  const { theme, accent } = getPrefs();
  let el = document.getElementById('fx-theme') as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = 'fx-theme';
    document.head.appendChild(el);
  }
  const light = `:root{${themeVars('light', accent)};color-scheme:light}`;
  const dark = `:root{${themeVars('dark', accent)};color-scheme:dark} .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.85) contrast(.9) saturate(.5)}`;
  el.textContent =
    theme === 'system' ? `${light}@media (prefers-color-scheme: dark){${dark}}` : theme === 'dark' ? dark : light;
  el.textContent += 'html,body{background:var(--fx-bg)}';
  document.documentElement.dataset.theme = theme;
  // the tab title and page language follow the app language (GjejSendin in Albanian, Foundly in English)
  const lang = getPrefs().lang;
  document.documentElement.lang = lang;
  document.title = lang === 'en' ? 'Foundly: lost and found items in Kosovo' : 'GjejSendin: sende të humbura dhe të gjetura';
}

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  apply();
  subscribePrefs(apply);
}

/** Is dark mode showing right now? (for the few things that are not CSS, e.g. the status bar) */
export function isDark(): boolean {
  const { theme } = getPrefs();
  if (theme === 'dark') return true;
  if (theme === 'light' || typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}
