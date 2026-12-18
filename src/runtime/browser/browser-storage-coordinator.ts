import { UI_ERROR } from "../../constants/errors.ts";
import {
  BROWSER_STORAGE_SCHEMA_VERSION,
  PERSISTENCE_KIND,
  STORAGE_INTENT,
  STORAGE_MODE,
} from "../../constants/browser-storage.ts";
import { codedError } from "../../coded-error.ts";
import { QID } from "../../constants/qids.ts";
import { assert, isPresent } from "../../guards.ts";
import { photoFileName } from "../../media.ts";
import { freezeDeep } from "../../application/immutable.ts";
import { conceptPhotoInput } from "./concept-photo-input.ts";
import type {
  BrowserStorageCoordinator,
  BrowserStorageCoordinatorOptions,
  BrowserStorageListener,
  BrowserStorageState,
  PersistenceStatus,
  StorageIntent,
  StorageMode,
  StoredDraft,
  StoredPhoto,
} from "../../types/browser-storage.ts";
import type { ConceptFile } from "../../types/session.ts";
import { systemClock } from "../../clock.ts";

function idlePersistence(): PersistenceStatus {
  return { kind: PERSISTENCE_KIND.idle };
}

function writeFailure(): PersistenceStatus {
  return {
    kind: PERSISTENCE_KIND.saveFailed,
    code: UI_ERROR.storageWriteFailed,
    retriable: true,
  };
}

function clearFailure(): PersistenceStatus {
  return {
    kind: PERSISTENCE_KIND.clearFailed,
    code: UI_ERROR.storageClearFailed,
  };
}

function defaultDraftId(): string {
  return crypto.randomUUID();
}

export function createBrowserStorageCoordinator(
  options: BrowserStorageCoordinatorOptions,
): BrowserStorageCoordinator {
  const clock = options.clock ?? systemClock;
  const createDraftId = options.createDraftId ?? defaultDraftId;
  const listeners = new Set<BrowserStorageListener>();
  let storageIntent: StorageIntent = STORAGE_INTENT.temporary;
  let storageMode: StorageMode = STORAGE_MODE.temporary;
  let persistence: PersistenceStatus = idlePersistence();
  let activeDraftId: string | null = null;
  let activeConsentedAt: string | null = null;
  let activeConsentAppVersion = options.appVersion;
  let activeWriteRevision = 0;
  let storedDrafts: BrowserStorageState["storedDrafts"] = [];
  let operationQueue: Promise<void> = Promise.resolve();

  function snapshot(): BrowserStorageState {
    return freezeDeep({
      storageIntent,
      storageMode,
      persistence,
      activeDraftId,
      storedDrafts,
    });
  }

  function publish(): void {
    const current = snapshot();
    [...listeners].forEach((listener) => listener(current));
  }

  function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = operationQueue.then(operation, operation);
    operationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  function activeConcept(): ConceptFile | null {
    return options.controller.snapshot().concept;
  }

  function isoNow(): string {
    return clock.now().toISOString();
  }

  async function storedPhotoFor(
    draftId: string,
    concept: ConceptFile,
  ): Promise<StoredPhoto | null> {
    const input = await conceptPhotoInput(concept, options.photoPort);
    if (!isPresent(input)) return null;
    return { draftId, bytes: input.bytes, mimeType: input.mime };
  }

  async function storedRecord(
    draftId: string,
    concept: ConceptFile,
    writerRevision: number,
  ): Promise<{ draft: StoredDraft; photo: StoredPhoto | null }> {
    const photo = await storedPhotoFor(draftId, concept);
    const consentedAt = activeConsentedAt ?? isoNow();
    return {
      draft: {
        draftId,
        storageSchemaVersion: BROWSER_STORAGE_SCHEMA_VERSION,
        concept,
        photoRef: isPresent(photo) ? { draftId } : null,
        consentedAt,
        appVersion: activeConsentAppVersion,
        writerSessionId: options.writerSessionId?.() ?? null,
        writerRevision,
      },
      photo,
    };
  }

  function assertWriteOwnership(): void {
    assert(
      !isPresent(options.canWrite) || options.canWrite(),
      codedError(UI_ERROR.writeOwnershipLost),
    );
  }

  async function refreshStoredDrafts(): Promise<void> {
    storedDrafts = await options.store.listDrafts();
  }

  async function persistCurrent(): Promise<boolean> {
    const concept = activeConcept();
    if (!isPresent(concept) || storageIntent === STORAGE_INTENT.temporary) {
      return true;
    }
    if (isPresent(options.canWrite) && !options.canWrite()) return false;
    const firstWrite = !isPresent(activeDraftId);
    const draftId = activeDraftId ?? createDraftId();
    activeDraftId = draftId;
    activeConsentedAt = activeConsentedAt ?? isoNow();
    persistence = { kind: PERSISTENCE_KIND.saving, startedAt: isoNow() };
    publish();
    try {
      const writeRevision = activeWriteRevision + 1;
      const record = await storedRecord(
        draftId,
        concept,
        writeRevision,
      );
      await options.store.saveDraft(record.draft, record.photo);
      activeWriteRevision = writeRevision;
      activeConsentedAt = record.draft.consentedAt;
      activeConsentAppVersion = record.draft.appVersion;
      storageMode = STORAGE_MODE.remembered;
      persistence = { kind: PERSISTENCE_KIND.saved, savedAt: isoNow() };
      if (firstWrite) {
        void options.persistencePort?.persist().catch(() => false);
      }
      await refreshStoredDrafts();
      publish();
      return true;
    } catch {
      persistence = writeFailure();
      publish();
      return false;
    }
  }

  function resetActiveDraft(): void {
    storageIntent = STORAGE_INTENT.temporary;
    storageMode = STORAGE_MODE.temporary;
    persistence = idlePersistence();
    activeDraftId = null;
    activeConsentedAt = null;
    activeConsentAppVersion = options.appVersion;
    activeWriteRevision = 0;
  }

  async function chooseRememberedInternal(): Promise<boolean> {
    if (!isPresent(activeConcept())) return false;
    if (storageMode === STORAGE_MODE.remembered) return true;
    storageIntent = STORAGE_INTENT.remembered;
    activeConsentedAt = activeConsentedAt ?? isoNow();
    publish();
    return await persistCurrent();
  }

  async function chooseTemporaryInternal(): Promise<boolean> {
    assertWriteOwnership();
    if (storageIntent === STORAGE_INTENT.temporary) return true;
    const draftId = activeDraftId;
    if (!isPresent(draftId)) {
      resetActiveDraft();
      publish();
      return true;
    }
    persistence = { kind: PERSISTENCE_KIND.clearing };
    publish();
    try {
      await options.store.clearDraft(draftId);
      resetActiveDraft();
      await refreshStoredDrafts();
      publish();
      return true;
    } catch {
      storageIntent = STORAGE_INTENT.remembered;
      storageMode = STORAGE_MODE.remembered;
      persistence = clearFailure();
      publish();
      return false;
    }
  }

  function prepareNewDraftInternal(): void {
    options.photoPort?.clear();
    resetActiveDraft();
    publish();
  }

  function prepareImportedDraftInternal(): void {
    options.photoPort?.clear();
    resetActiveDraft();
    publish();
  }

  async function resumeStoredDraftInternal(
    draftId: string,
  ): Promise<ConceptFile | null> {
    const loaded = await options.store.loadDraft(draftId);
    if (!isPresent(loaded)) return null;
    options.photoPort?.clear();
    const concept = loaded.draft.concept;
    const file = photoFileName(concept.answers[QID.photo]);
    if (
      isPresent(loaded.photo) && isPresent(file) && isPresent(options.photoPort)
    ) {
      options.photoPort.seed(file, {
        bytes: loaded.photo.bytes,
        mime: loaded.photo.mimeType,
      });
    }
    storageIntent = STORAGE_INTENT.remembered;
    storageMode = STORAGE_MODE.remembered;
    persistence = idlePersistence();
    activeDraftId = draftId;
    activeConsentedAt = loaded.draft.consentedAt;
    activeConsentAppVersion = loaded.draft.appVersion;
    activeWriteRevision = loaded.draft.writerRevision ?? 0;
    options.controller.adoptConcept(concept);
    publish();
    return concept;
  }

  async function discardStoredDraftInternal(draftId: string): Promise<void> {
    assertWriteOwnership();
    assert(
      draftId !== activeDraftId,
      codedError(UI_ERROR.activeDraftDiscard),
    );
    await options.store.clearDraft(draftId);
    await refreshStoredDrafts();
    publish();
  }

  async function clearActiveStoredDraftInternal(): Promise<void> {
    assertWriteOwnership();
    const draftId = activeDraftId;
    try {
      if (isPresent(draftId)) await options.store.clearDraft(draftId);
      resetActiveDraft();
      await refreshStoredDrafts();
      publish();
    } catch (cause) {
      persistence = clearFailure();
      publish();
      throw cause;
    }
  }

  return {
    snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refreshDrafts: () =>
      enqueue(async () => {
        await refreshStoredDrafts();
        publish();
      }),
    prepareNewDraft: () =>
      enqueue(() => Promise.resolve(prepareNewDraftInternal())),
    prepareImportedDraft: () =>
      enqueue(() => Promise.resolve(prepareImportedDraftInternal())),
    chooseRemembered: () => enqueue(chooseRememberedInternal),
    chooseTemporary: () => enqueue(chooseTemporaryInternal),
    saveNow: () =>
      enqueue(async () => {
        await persistCurrent();
      }),
    settle: () => enqueue(() => Promise.resolve()),
    resumeStoredDraft: (draftId) =>
      enqueue(() => resumeStoredDraftInternal(draftId)),
    discardStoredDraft: (draftId) =>
      enqueue(() => discardStoredDraftInternal(draftId)),
    clearActiveStoredDraft: () => enqueue(clearActiveStoredDraftInternal),
  };
}
