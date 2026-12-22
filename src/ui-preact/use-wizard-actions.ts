import { isMemoryOnlyStorage } from "../application/browser-storage-predicates.ts";
import { SCREEN } from "../constants/screens.ts";
import { isPresent } from "../guards.ts";
import type { AppSession } from "../types/ui/wizard.ts";
import type { BrowserTabActivation } from "../types/ui/tabs.ts";
import type { FinishServices } from "../types/ui/export.ts";
import type {
  BrowserDraftTarget,
  WizardActions,
  WizardActionsOptions,
} from "../types/ui/wizard-actions.ts";
import type { WizardBoot } from "../types/ui/wizard-boot.ts";
import { clearPersistedConcept } from "./clear-persisted-concept.ts";
import { storedWithAnswers } from "./stored-concept.ts";

function browserDraftTarget(
  storage: AppSession["browserStorage"],
  draftId: string | undefined,
): BrowserDraftTarget | null {
  if (!isPresent(storage) || !isPresent(draftId)) return null;
  return { storage, draftId };
}

async function prepareFreshDraft(session: AppSession): Promise<void> {
  const storage = session.browserStorage;
  if (isPresent(storage)) {
    await storage.prepareNewDraft();
    return;
  }
  await session.startPort?.clearConcept();
}

function discardActivationFor(
  session: AppSession,
  draftId: string,
): BrowserTabActivation {
  return async function activateDiscard(): Promise<void> {
    try {
      await session.browserStorage?.discardStoredDraft(draftId);
    } finally {
      await session.tabCoordinator?.releaseActive();
    }
  };
}

function finishServicesFor(
  session: AppSession,
  boot: WizardBoot,
): FinishServices | undefined {
  if (!isPresent(session.startPort)) return undefined;

  function clearStoredConcept(): Promise<void> {
    return clearPersistedConcept(session);
  }

  function onFinished(): void {
    const complete = () => {
      boot.setStoredConcept(null);
      session.controller.clearConcept();
      boot.setScreen(SCREEN.done);
    };
    const release = session.tabCoordinator?.releaseActive() ??
      Promise.resolve();
    void release.catch(() => undefined).then(complete);
  }

  return { clearStoredConcept, onFinished };
}

export function useWizardActions(
  options: WizardActionsOptions,
): WizardActions {
  const { session, boot, claimActivation, setEntryNotice } = options;

  async function activateFresh(): Promise<void> {
    await prepareFreshDraft(session);
    boot.setStoredConcept(null);
    setEntryNotice(null);
    session.controller.startNewConcept();
    boot.setScreen(SCREEN.wizard);
  }

  async function startFresh(): Promise<void> {
    if (await claimActivation(activateFresh)) await activateFresh();
  }

  function resumeLegacyConcept(): void {
    const concept = boot.storedConcept;
    if (!isPresent(concept)) return;
    session.controller.adoptConcept(concept);
    boot.setScreen(SCREEN.wizard);
  }

  async function resumeBrowserDraft(target: BrowserDraftTarget): Promise<void> {
    try {
      const concept = await target.storage.resumeStoredDraft(target.draftId);
      if (isPresent(concept)) boot.setScreen(SCREEN.wizard);
    } catch (cause) {
      boot.showBootError(cause);
    }
  }

  async function activateResume(draftId?: string): Promise<void> {
    setEntryNotice(null);
    const target = browserDraftTarget(session.browserStorage, draftId);
    if (isPresent(target)) {
      await resumeBrowserDraft(target);
      return;
    }
    resumeLegacyConcept();
  }

  async function resumeStored(draftId?: string): Promise<void> {
    const activate = () => activateResume(draftId);
    if (await claimActivation(activate)) await activate();
  }

  async function discardStoredDraft(draftId: string): Promise<void> {
    const activate = discardActivationFor(session, draftId);
    if (await claimActivation(activate)) await activate();
  }

  async function clearMemoryDraft(): Promise<void> {
    await session.browserStorage?.prepareNewDraft();
    session.controller.clearConcept();
  }

  async function persistCurrentDraft(): Promise<void> {
    await session.saveCoordinator?.saveNow();
    boot.setStoredConcept(
      storedWithAnswers(session.controller.snapshot().concept),
    );
  }

  async function exitToStart(): Promise<void> {
    if (
      isMemoryOnlyStorage(
        session.persistentByDefault,
        boot.browserStorageState,
      )
    ) {
      await clearMemoryDraft();
    } else {
      await persistCurrentDraft();
    }
    await session.tabCoordinator?.releaseActive();
    boot.setScreen(SCREEN.start);
  }

  async function exitAfterTakeover(): Promise<void> {
    await clearMemoryDraft();
    boot.setStoredConcept(null);
    setEntryNotice(null);
    boot.setScreen(SCREEN.start);
  }

  return {
    startFresh,
    resumeStored,
    discardStoredDraft,
    exitToStart,
    exitAfterTakeover,
    finish: finishServicesFor(session, boot),
  };
}
