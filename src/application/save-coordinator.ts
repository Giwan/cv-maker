import { hasContent, isPresent } from "../guards.ts";
import type {
  SaveCoordinator,
  SaveCoordinatorOptions,
  SaveScheduler,
} from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";

const DEFAULT_SAVE_DEBOUNCE_MS = 400;

function systemScheduler(): SaveScheduler {
  return {
    setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
    clearTimeout: (handle) => clearTimeout(handle as number),
  };
}

function activeConcept(options: SaveCoordinatorOptions): ConceptFile | null {
  return options.controller.snapshot().concept;
}

function saveableConcept(
  options: SaveCoordinatorOptions,
): ConceptFile | null {
  const concept = activeConcept(options);
  if (!isPresent(concept) || !hasContent(concept.answers)) return null;
  return concept;
}

export function createSaveCoordinator(
  options: SaveCoordinatorOptions,
): SaveCoordinator {
  const scheduler = options.scheduler ?? systemScheduler();
  const debounceMs = options.debounceMs ?? DEFAULT_SAVE_DEBOUNCE_MS;
  let timer: unknown = null;
  let saving = false;
  let pendingSave = false;
  let disposed = false;

  function clearPendingTimer(): void {
    if (!isPresent(timer)) return;
    scheduler.clearTimeout(timer);
    timer = null;
  }

  async function save(): Promise<void> {
    if (disposed) return;
    if (saving) {
      pendingSave = true;
      return;
    }
    const concept = saveableConcept(options);
    if (!isPresent(concept)) return;
    saving = true;
    try {
      await options.savePort.save(concept);
      options.onSaved?.();
    } catch (error) {
      options.onError?.(error);
    } finally {
      saving = false;
      if (pendingSave && !disposed) {
        pendingSave = false;
        void save();
      }
    }
  }

  function scheduleSave(): void {
    if (disposed) return;
    clearPendingTimer();
    if (!isPresent(saveableConcept(options))) return;
    timer = scheduler.setTimeout(() => {
      timer = null;
      void save();
    }, debounceMs);
  }

  async function saveNow(): Promise<void> {
    clearPendingTimer();
    await save();
  }

  function dispose(): void {
    disposed = true;
    clearPendingTimer();
    unsubscribe();
  }

  const unsubscribe = options.controller.subscribe(scheduleSave);

  return { saveNow, dispose };
}
