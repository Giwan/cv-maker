import { isPresent } from "../guards.ts";

function localStorageOrNull(): Storage | null {
  try {
    const candidate = (globalThis as { localStorage?: Storage }).localStorage;
    return isPresent(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function readLocalItem(key: string): string | null {
  const store = localStorageOrNull();
  if (!isPresent(store)) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocalItem(key: string, value: string): boolean {
  const store = localStorageOrNull();
  if (!isPresent(store)) return false;
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
