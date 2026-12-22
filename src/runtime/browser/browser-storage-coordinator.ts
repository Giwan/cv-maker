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
import { isRememberedStorageMode } from "../../application/browser-storage-predicates.ts";
import { conceptPhotoInput } from "./concept-photo-input.ts";
import type {
  BrowserStorageCoordinator,
  BrowserStorageCoordinatorOptions,
  BrowserStorageListener,
  BrowserStorageState,
  DraftWriteIdentity,
  PersistenceStatus,
  StorageIntent,
  StorageMode,
  StoredDraft,
  StoredPhoto,
} from "../../types/browser-storage.ts";
import type { ConceptFile } from "../../types/session.ts";
import type { PhotoInput } from "../../types/pdf.ts";
import type { StoredPhotoReference } from "../../types/storage.ts";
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
  let activeConceptCreatedAt: string | null = null;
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

  function hasPersistentDraft(concept: ConceptFile): boolean {
    return isRememberedStorageMode(storageMode) &&
      isPresent(activeDraftId) &&
      activeConceptCreatedAt === concept.meta.createdAt;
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
    identity: DraftWriteIdentity,
    concept: ConceptFile,
    writerRevision: number,
  ): Promise<{ draft: StoredDraft; photo: StoredPhoto | null }> {
    const photo = await storedPhotoFor(identity.draftId, concept);
    return {
      draft: {
        draftId: identity.draftId,
        storageSchemaVersion: BROWSER_STORAGE_SCHEMA_VERSION,
        concept,
        photoRef: isPresent(photo) ? { draftId: identity.draftId } : null,
        consentedAt: identity.consentedAt,
        appVersion: identity.appVersion,
        writerSessionId: options.writerSessionId?.() ?? null,
        writerRevision,
      },
      photo,
    };
  }

  function hasWriteOwnership(): boolean {
    return !isPresent(options.canWrite) || options.canWrite();
  }

  function assertWriteOwnership(): void {
    assert(
      hasWriteOwnership(),
      codedError(UI_ERROR.writeOwnershipLost),
    );
  }

  function assertPersistentWriteOwnership(): void {
    if (hasWriteOwnership()) return;
    persistence = writeFailure();
    publish();
    assertWriteOwnership();
  }

  async function refreshStoredDrafts(): Promise<void> {
    storedDrafts = await options.store.listDrafts();
  }

  function draftWriteIdentity(): DraftWriteIdentity {
    return {
      draftId: activeDraftId ?? createDraftId(),
      consentedAt: activeConsentedAt ?? isoNow(),
      appVersion: activeConsentAppVersion,
    };
  }

  function commitWriteIdentity(
    identity: DraftWriteIdentity,
    conceptCreatedAt: string,
  ): void {
    activeDraftId = identity.draftId;
    activeConceptCreatedAt = conceptCreatedAt;
    activeConsentedAt = identity.consentedAt;
    activeConsentAppVersion = identity.appVersion;
  }

  async function persistCurrent(concept: ConceptFile): Promise<boolean> {
    if (storageIntent === STORAGE_INTENT.temporary) return true;
    assertPersistentWriteOwnership();
    const firstWrite = !isPresent(activeDraftId);
    const identity = draftWriteIdentity();
    persistence = { kind: PERSISTENCE_KIND.saving, startedAt: isoNow() };
    publish();
    try {
      const writeRevision = activeWriteRevision + 1;
      const record = await storedRecord(
        identity,
        concept,
        writeRevision,
      );
      await options.store.saveDraft(record.draft, record.photo);
      activeWriteRevision = writeRevision;
      commitWriteIdentity(identity, concept.meta.createdAt);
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
    activeConceptCreatedAt = null;
    activeConsentedAt = null;
    activeConsentAppVersion = options.appVersion;
    activeWriteRevision = 0;
  }

  async function chooseRememberedInternal(): Promise<boolean> {
    const concept = activeConcept();
    if (!isPresent(concept)) return false;
    if (storageMode === STORAGE_MODE.remembered) return true;
    storageIntent = STORAGE_INTENT.remembered;
    publish();
    return await persistCurrent(concept);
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

  async function preservedPhotoInput(
    photo: StoredPhotoReference | null,
  ): Promise<PhotoInput | null> {
    if (!isPresent(photo)) return null;
    if (!isPresent(options.photoPort)) return null;
    try {
      const bytes = await options.photoPort.read(photo.file);
      assert(isPresent(bytes), codedError(UI_ERROR.storageReadFailed));
      return { bytes, mime: photo.mime };
    } catch {
      throw codedError(UI_ERROR.storageReadFailed);
    }
  }

  function seedPreservedPhoto(
    photo: StoredPhotoReference | null,
    input: PhotoInput | null,
  ): void {
    if (!isPresent(photo)) return;
    if (!isPresent(input)) return;
    options.photoPort?.seed(photo.file, input);
  }

  async function prepareImportedDraftInternal(
    photo: StoredPhotoReference | null,
  ): Promise<void> {
    const preserved = await preservedPhotoInput(photo);
    options.photoPort?.clear();
    resetActiveDraft();
    seedPreservedPhoto(photo, preserved);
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
    activeConceptCreatedAt = concept.meta.createdAt;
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

  async function saveInternal(concept: ConceptFile): Promise<void> {
    const persisted = await persistCurrent(concept);
    assert(persisted, codedError(UI_ERROR.storageWriteFailed));
  }

  return {
    hasPersistentDraft,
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
    prepareImportedDraft: (photo) =>
      enqueue(() => prepareImportedDraftInternal(photo ?? null)),
    chooseRemembered: () => enqueue(chooseRememberedInternal),
    chooseTemporary: () => enqueue(chooseTemporaryInternal),
    save: (concept) => enqueue(() => saveInternal(concept)),
    settle: () => enqueue(() => Promise.resolve()),
    resumeStoredDraft: (draftId) =>
      enqueue(() => resumeStoredDraftInternal(draftId)),
    discardStoredDraft: (draftId) =>
      enqueue(() => discardStoredDraftInternal(draftId)),
    clearActiveStoredDraft: () => enqueue(clearActiveStoredDraftInternal),
  };
}
