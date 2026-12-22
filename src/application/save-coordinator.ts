import { hasContent, isPresent } from "../guards.ts";
import { systemScheduler } from "../scheduler.ts";
import type {
  ConceptSavePort,
  SaveCoordinator,
  SaveCoordinatorOptions,
  SaveHistory,
  SessionSnapshot,
} from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";

const DEFAULT_SAVE_DEBOUNCE_MS = 400;

function emptySaveHistory(): SaveHistory {
  return { draftCreatedAt: null, hasPersistentAnswers: false };
}

function isSameDraft(
  history: SaveHistory,
  concept: ConceptFile,
): boolean {
  return history.draftCreatedAt === concept.meta.createdAt;
}

function observeDraft(
  history: SaveHistory,
  snapshot: SessionSnapshot,
  inferPersistentDrafts: boolean,
): SaveHistory {
  const concept = snapshot.concept;
  if (!isPresent(concept)) return emptySaveHistory();
  if (isSameDraft(history, concept)) return history;
  return {
    draftCreatedAt: concept.meta.createdAt,
    hasPersistentAnswers: inferPersistentDrafts &&
      hasContent(concept.answers),
  };
}

function recordSuccessfulWrite(
  history: SaveHistory,
  concept: ConceptFile,
  persistentWrite: boolean,
): SaveHistory {
  return {
    draftCreatedAt: concept.meta.createdAt,
    hasPersistentAnswers: history.hasPersistentAnswers ||
      (persistentWrite && hasContent(concept.answers)),
  };
}

function hasPersistentAnswers(
  history: SaveHistory,
  concept: ConceptFile,
): boolean {
  return isSameDraft(history, concept) && history.hasPersistentAnswers;
}

function hasPersistentDraft(
  snapshot: SessionSnapshot,
  savePort: ConceptSavePort,
): boolean {
  const concept = snapshot.concept;
  return isPresent(concept) &&
    savePort.hasPersistentDraft?.(concept) === true;
}

function withPersistentDraft(
  history: SaveHistory,
  persistent: boolean,
): SaveHistory {
  return persistent ? { ...history, hasPersistentAnswers: true } : history;
}

function saveableConcept(
  snapshot: SessionSnapshot,
  history: SaveHistory,
): ConceptFile | null {
  const concept = snapshot.concept;
  if (!isPresent(concept)) return null;
  if (hasContent(concept.answers)) return concept;
  return hasPersistentAnswers(history, concept) ? concept : null;
}

export function createSaveCoordinator(
  options: SaveCoordinatorOptions,
): SaveCoordinator {
  const scheduler = options.scheduler ?? systemScheduler();
  const debounceMs = options.debounceMs ?? DEFAULT_SAVE_DEBOUNCE_MS;
  let timer: unknown = null;
  let saveChain: Promise<void> = Promise.resolve();
  let lastWrittenRevision: number | null = null;
  let history = emptySaveHistory();
  let disposed = false;
  const inferPersistentDrafts = !isPresent(options.savePort.hasPersistentDraft);

  function observe(snapshot: SessionSnapshot): void {
    const next = observeDraft(history, snapshot, inferPersistentDrafts);
    if (next.draftCreatedAt !== history.draftCreatedAt) {
      lastWrittenRevision = null;
    }
    history = withPersistentDraft(
      next,
      hasPersistentDraft(snapshot, options.savePort),
    );
  }

  function clearPendingTimer(): void {
    if (!isPresent(timer)) return;
    scheduler.clearTimeout(timer);
    timer = null;
  }

  function commitSuccessfulWrite(
    state: SessionSnapshot,
    concept: ConceptFile,
  ): void {
    if (!isSameDraft(history, concept)) return;
    lastWrittenRevision = state.revision;
    const persistentWrite = options.savePort.hasPersistentDraft?.(concept) ??
      true;
    history = recordSuccessfulWrite(history, concept, persistentWrite);
  }

  async function writeActiveConcept(): Promise<void> {
    const state = options.controller.snapshot();
    observe(state);
    const concept = saveableConcept(state, history);
    if (!isPresent(concept)) return;
    if (state.revision === lastWrittenRevision) return;
    try {
      await options.savePort.save(concept);
      commitSuccessfulWrite(state, concept);
      options.onSaved?.();
    } catch (error) {
      options.onError?.(error);
    }
  }

  function save(): Promise<void> {
    if (disposed) return saveChain;
    const operation = saveChain.then(writeActiveConcept);
    saveChain = operation;
    return operation;
  }

  function scheduleSave(): void {
    if (disposed) return;
    clearPendingTimer();
    const state = options.controller.snapshot();
    observe(state);
    const concept = saveableConcept(state, history);
    if (!isPresent(concept)) return;
    timer = scheduler.setTimeout(() => {
      timer = null;
      void save();
    }, debounceMs);
  }

  async function saveNow(): Promise<void> {
    clearPendingTimer();
    await save();
  }

  function cancelPending(): void {
    clearPendingTimer();
  }

  function dispose(): void {
    disposed = true;
    clearPendingTimer();
    unsubscribe();
  }

  observe(options.controller.snapshot());
  const unsubscribe = options.controller.subscribe(scheduleSave);

  return { saveNow, cancelPending, dispose };
}
