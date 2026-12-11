import type { IDB_TRANSACTION_MODE } from "../constants/browser-storage.ts";

export type BrowserIdbTransactionMode =
  (typeof IDB_TRANSACTION_MODE)[keyof typeof IDB_TRANSACTION_MODE];

export interface BrowserIdbRequest<T> {
  result: T;
  error: unknown;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
}

export interface BrowserIdbObjectStore {
  get(key: string): BrowserIdbRequest<unknown>;
  getAll(): BrowserIdbRequest<unknown[]>;
  put(value: unknown, key: string): BrowserIdbRequest<unknown>;
  delete(key: string): BrowserIdbRequest<unknown>;
}

export interface BrowserIdbTransaction {
  error: unknown;
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  objectStore(name: string): BrowserIdbObjectStore;
}

export interface BrowserIdbDatabase {
  objectStoreNames: { contains(name: string): boolean };
  createObjectStore(name: string): BrowserIdbObjectStore;
  transaction(
    storeNames: string[],
    mode: BrowserIdbTransactionMode,
  ): BrowserIdbTransaction;
}

export interface BrowserIdbOpenRequest
  extends BrowserIdbRequest<BrowserIdbDatabase> {
  onupgradeneeded: (() => void) | null;
}

export interface BrowserIndexedDb {
  open(name: string, version: number): BrowserIdbOpenRequest;
}
