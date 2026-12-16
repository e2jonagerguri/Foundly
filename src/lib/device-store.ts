/**
 * Small synchronous key–value storage for settings that must be known before the first paint
 * (theme, colour, language). Web: localStorage. Phones: device-store.native.ts (SQLite key–value store).
 */
const ok = typeof window !== 'undefined' && !!window.localStorage;

export function getItemSync(key: string): string | null {
  try {
    return ok ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

export function setItem(key: string, value: string): void {
  try {
    if (ok) window.localStorage.setItem(key, value);
  } catch {
    // private mode or full storage: the choice just isn't remembered
  }
}
