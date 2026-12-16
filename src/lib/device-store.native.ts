import { Storage } from 'expo-sqlite/kv-store';

/** Phones: the same small synchronous storage, kept in the app's SQLite key–value store. */
export function getItemSync(key: string): string | null {
  try {
    return Storage.getItemSync(key);
  } catch {
    return null;
  }
}

export function setItem(key: string, value: string): void {
  try {
    Storage.setItemSync(key, value);
  } catch {
    // storage unavailable: the choice just isn't remembered
  }
}
