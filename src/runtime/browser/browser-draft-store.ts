import {
  BROWSER_STORAGE_DATABASE,
  IDB_TRANSACTION_MODE,
} from "../../constants/browser-storage.ts";
import { UI_ERROR } from "../../constants/errors.ts";
import { codedError } from "../../coded-error.ts";
import { assert, isPresent } from "../../guards.ts";
import type {
  BrowserDraftStore,
  StoredDraft,
  StoredDraftSummary,
  StoredPhoto,
} from "../../types/browser-storage.ts";
import type {
  BrowserIdbDatabase,
  BrowserIdbObjectStore,
  BrowserIdbOpenRequest,
  BrowserIdbRequest,
  BrowserIdbTransaction,
  BrowserIdbTransactionMode,
  BrowserIndexedDb,
} from "../../types/indexeddb.ts";

function requestResult<T>(request: BrowserIdbRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionFinished(
  transaction: BrowserIdbTransaction,
): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function createMissingStore(
  database: BrowserIdbDatabase,
  name: string,
): void {
  if (!database.objectStoreNames.contains(name)) {
    database.createObjectStore(name);
  }
}

function upgradeDatabase(request: BrowserIdbOpenRequest): void {
  const database = request.result;
  createMissingStore(database, BROWSER_STORAGE_DATABASE.draftsStore);
  createMissingStore(database, BROWSER_STORAGE_DATABASE.photosStore);
}

function installedIndexedDb(): BrowserIndexedDb {
  const candidate = (globalThis as { indexedDB?: BrowserIndexedDb }).indexedDB;
  assert(
    isPresent(candidate),
    codedError(UI_ERROR.indexedDbUnavailable),
  );
  return candidate;
}

export function hasIndexedDb(): boolean {
  return isPresent((globalThis as { indexedDB?: BrowserIndexedDb }).indexedDB);
}

export function openBrowserStorageDatabase(): Promise<BrowserIdbDatabase> {
  return new Promise((resolve, reject) => {
    const request = installedIndexedDb().open(
      BROWSER_STORAGE_DATABASE.name,
      BROWSER_STORAGE_DATABASE.version,
    );
    request.onupgradeneeded = () => upgradeDatabase(request);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function stores(transaction: BrowserIdbTransaction): {
  drafts: BrowserIdbObjectStore;
  photos: BrowserIdbObjectStore;
} {
  return {
    drafts: transaction.objectStore(BROWSER_STORAGE_DATABASE.draftsStore),
    photos: transaction.objectStore(BROWSER_STORAGE_DATABASE.photosStore),
  };
}

function summaryOf(draft: StoredDraft): StoredDraftSummary {
  return {
    draftId: draft.draftId,
    questionSetId: draft.concept.questions.id,
    questionSetVersion: draft.concept.questions.version,
    createdAt: draft.concept.meta.createdAt,
    updatedAt: draft.concept.meta.updatedAt,
    hasPhoto: isPresent(draft.photoRef),
    answerCount: Object.keys(draft.concept.answers).length,
    storageSchemaVersion: draft.storageSchemaVersion,
  };
}

function newestFirst(
  left: StoredDraftSummary,
  right: StoredDraftSummary,
): number {
  return right.updatedAt.localeCompare(left.updatedAt);
}

function storedRecords(values: unknown[]): StoredDraft[] {
  return values as StoredDraft[];
}

function optionalRecord<T>(value: unknown): T | undefined {
  return value as T | undefined;
}

export function createIndexedDbDraftStore(
  openDatabase: () => Promise<BrowserIdbDatabase> = openBrowserStorageDatabase,
): BrowserDraftStore {
  let databasePromise: Promise<BrowserIdbDatabase> | null = null;

  function database(): Promise<BrowserIdbDatabase> {
    if (!isPresent(databasePromise)) databasePromise = openDatabase();
    return databasePromise;
  }

  async function transaction(
    mode: BrowserIdbTransactionMode,
  ): Promise<BrowserIdbTransaction> {
    const db = await database();
    return db.transaction(
      [
        BROWSER_STORAGE_DATABASE.draftsStore,
        BROWSER_STORAGE_DATABASE.photosStore,
      ],
      mode,
    );
  }

  return {
    listDrafts: async () => {
      const tx = await transaction(IDB_TRANSACTION_MODE.readonly);
      const records = storedRecords(
        await requestResult(stores(tx).drafts.getAll()),
      );
      await transactionFinished(tx);
      const summaries = records.map(summaryOf);
      summaries.sort(newestFirst);
      return summaries;
    },
    loadDraft: async (draftId) => {
      const tx = await transaction(IDB_TRANSACTION_MODE.readonly);
      const { drafts, photos } = stores(tx);
      const [draft, photo] = await Promise.all([
        requestResult(drafts.get(draftId)).then(optionalRecord<StoredDraft>),
        requestResult(photos.get(draftId)).then(optionalRecord<StoredPhoto>),
      ]);
      await transactionFinished(tx);
      if (!isPresent(draft)) return null;
      return { draft, photo: photo ?? null };
    },
    saveDraft: async (draft, photo) => {
      const tx = await transaction(IDB_TRANSACTION_MODE.readwrite);
      const { drafts, photos } = stores(tx);
      drafts.put(draft, draft.draftId);
      if (isPresent(photo)) {
        photos.put(photo, draft.draftId);
      } else {
        photos.delete(draft.draftId);
      }
      await transactionFinished(tx);
    },
    clearDraft: async (draftId) => {
      const tx = await transaction(IDB_TRANSACTION_MODE.readwrite);
      const { drafts, photos } = stores(tx);
      drafts.delete(draftId);
      photos.delete(draftId);
      await transactionFinished(tx);
    },
  };
}
