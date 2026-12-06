import { isPresent } from "../../guards.ts";
import type {
  BrowserStoragePersistencePort,
  NavigatorStoragePersistence,
} from "../../types/browser-storage.ts";

function navigatorStorage(): NavigatorStoragePersistence | null {
  const candidate = (globalThis as {
    navigator?: { storage?: NavigatorStoragePersistence };
  }).navigator?.storage;
  return isPresent(candidate) ? candidate : null;
}

export function createBrowserPersistencePort():
  | BrowserStoragePersistencePort
  | null {
  const storage = navigatorStorage();
  const persist = storage?.persist;
  if (!isPresent(storage) || !isPresent(persist)) return null;
  return { persist: () => persist.call(storage) };
}
