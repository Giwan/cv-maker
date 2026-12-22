import type {
  BrowserPhotoPort,
  ConceptSavePort,
  SessionController,
} from "./application.ts";
import type { Clock } from "./clock.ts";
import type { UiErrorCode } from "./errors.ts";
import type { ConceptFile } from "./session.ts";
import type { StoredPhotoReference } from "./storage.ts";
import type {
  PERSISTENCE_KIND,
  STORAGE_INTENT,
  STORAGE_MODE,
} from "../constants/browser-storage.ts";

export interface StoredDraftSummary {
  draftId: string;
  questionSetId: string;
  questionSetVersion: number;
  createdAt: string;
  updatedAt: string;
  hasPhoto: boolean;
  answerCount: number;
  storageSchemaVersion: number;
}

export interface DraftWriteIdentity {
  draftId: string;
  consentedAt: string;
  appVersion: string;
}

export interface StoredDraft {
  draftId: string;
  storageSchemaVersion: number;
  concept: ConceptFile;
  photoRef: { draftId: string } | null;
  consentedAt: string;
  appVersion: string;
  writerSessionId: string | null;
  writerRevision: number;
}

export interface StoredPhoto {
  draftId: string;
  bytes: Uint8Array;
  mimeType: string;
}

export interface LoadedStoredDraft {
  draft: StoredDraft;
  photo: StoredPhoto | null;
}

export interface NavigatorStoragePersistence {
  persist?: () => Promise<boolean>;
}

export interface BrowserStoragePersistencePort {
  persist(): Promise<boolean>;
}

export interface BrowserDraftStore {
  listDrafts(): Promise<StoredDraftSummary[]>;
  loadDraft(draftId: string): Promise<LoadedStoredDraft | null>;
  saveDraft(draft: StoredDraft, photo: StoredPhoto | null): Promise<void>;
  clearDraft(draftId: string): Promise<void>;
}

export type StorageIntent =
  (typeof STORAGE_INTENT)[keyof typeof STORAGE_INTENT];
export type StorageMode = (typeof STORAGE_MODE)[keyof typeof STORAGE_MODE];
export type PersistenceKind =
  (typeof PERSISTENCE_KIND)[keyof typeof PERSISTENCE_KIND];

export type PersistenceStatus =
  | { kind: typeof PERSISTENCE_KIND.unavailable; reason: string }
  | { kind: typeof PERSISTENCE_KIND.idle }
  | { kind: typeof PERSISTENCE_KIND.saving; startedAt: string }
  | { kind: typeof PERSISTENCE_KIND.saved; savedAt: string }
  | {
    kind: typeof PERSISTENCE_KIND.saveFailed;
    code: UiErrorCode;
    retriable: boolean;
  }
  | { kind: typeof PERSISTENCE_KIND.clearing }
  | { kind: typeof PERSISTENCE_KIND.clearFailed; code: UiErrorCode };

export type FailedPersistenceStatus = Extract<
  PersistenceStatus,
  { code: UiErrorCode }
>;

export interface BrowserStorageState {
  storageIntent: StorageIntent;
  storageMode: StorageMode;
  persistence: PersistenceStatus;
  activeDraftId: string | null;
  storedDrafts: StoredDraftSummary[];
}

export type BrowserStorageListener = (state: BrowserStorageState) => void;

export interface BrowserStorageCoordinator extends ConceptSavePort {
  hasPersistentDraft(concept: ConceptFile): boolean;
  snapshot(): BrowserStorageState;
  subscribe(listener: BrowserStorageListener): () => void;
  refreshDrafts(): Promise<void>;
  prepareNewDraft(): Promise<void>;
  prepareImportedDraft(photo?: StoredPhotoReference | null): Promise<void>;
  chooseRemembered(): Promise<boolean>;
  chooseTemporary(): Promise<boolean>;
  settle(): Promise<void>;
  resumeStoredDraft(draftId: string): Promise<ConceptFile | null>;
  discardStoredDraft(draftId: string): Promise<void>;
  clearActiveStoredDraft(): Promise<void>;
}

export type DraftIdFactory = () => string;

export interface BrowserStorageCoordinatorOptions {
  controller: SessionController;
  store: BrowserDraftStore;
  photoPort: BrowserPhotoPort | null;
  persistencePort?: BrowserStoragePersistencePort | null;
  appVersion: string;
  clock?: Clock;
  createDraftId?: DraftIdFactory;
  writerSessionId?: () => string | null;
  canWrite?: () => boolean;
}
