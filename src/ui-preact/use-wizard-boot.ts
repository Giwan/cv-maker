import { useEffect, useState } from "preact/hooks";
import { isUnsupportedBrowserTabStatus } from "../application/browser-tab-predicates.ts";
import { SCREEN } from "../constants/screens.ts";
import { isPresent } from "../guards.ts";
import { errorText } from "../locales.ts";
import type { BrowserStorageState } from "../types/browser-storage.ts";
import type { ConceptFile } from "../types/session.ts";
import type { WizardScreen } from "../types/ui/screens.ts";
import type { StartPort } from "../types/ui/start.ts";
import type { WizardBoot, WizardBootOptions } from "../types/ui/wizard-boot.ts";
import { useStrings } from "./locale-context.ts";
import { storedWithAnswers } from "./stored-concept.ts";
import { useCurrent } from "./use-current.ts";
import { useMounted } from "./use-mounted.ts";

async function clearMissingStoredConcept(
  startPort: StartPort,
  concept: ConceptFile | null,
): Promise<void> {
  if (isPresent(concept)) return;
  await startPort.clearConcept().catch(() => undefined);
}

export function useWizardBoot(
  options: WizardBootOptions,
): WizardBoot {
  const { session } = options;
  const strings = useStrings();
  const stringsRef = useCurrent(strings);
  const [screen, setScreen] = useState<WizardScreen>(SCREEN.loading);
  const [bootError, setBootError] = useState<string | null>(null);
  const [storedConcept, setStoredConcept] = useState<ConceptFile | null>(null);
  const [storedDrafts, setStoredDrafts] = useState<
    WizardBoot["storedDrafts"]
  >([]);
  const [browserStorageState, setBrowserStorageState] = useState<
    BrowserStorageState | null
  >(null);
  const mounted = useMounted();

  function showUnsupportedTabs(): void {
    setBootError(stringsRef.current.tabs.unsupported);
    setScreen(SCREEN.bootError);
  }

  function showBootError(cause: unknown): void {
    setBootError(errorText(cause, stringsRef.current));
    setScreen(SCREEN.bootError);
  }

  async function assertTabSupport(): Promise<void> {
    if (session.persistentByDefault) return;
    const coordinator = session.tabCoordinator;
    if (!isPresent(coordinator)) {
      throw new Error(stringsRef.current.tabs.unsupported);
    }
    const status = await coordinator.detectConflict();
    if (isUnsupportedBrowserTabStatus(status)) {
      throw new Error(stringsRef.current.tabs.unsupported);
    }
  }

  async function openBrowserStart(): Promise<boolean> {
    const storage = session.browserStorage;
    if (!isPresent(storage)) return false;
    await storage.refreshDrafts();
    if (!mounted.current) return true;
    setStoredConcept(null);
    setStoredDrafts(storage.snapshot().storedDrafts);
    setScreen(SCREEN.start);
    return true;
  }

  async function openStartPort(startPort: StartPort | null): Promise<void> {
    if (!isPresent(startPort)) {
      session.controller.startNewConcept();
      setScreen(SCREEN.wizard);
      return;
    }
    const loaded = storedWithAnswers(await startPort.loadConcept());
    if (!mounted.current) return;
    await clearMissingStoredConcept(startPort, loaded);
    if (!mounted.current) return;
    setStoredConcept(loaded);
    setScreen(SCREEN.start);
  }

  async function boot(startPort: StartPort | null): Promise<void> {
    setBootError(null);
    setScreen(SCREEN.loading);
    try {
      await assertTabSupport();
      if (!mounted.current) return;
      if (await openBrowserStart()) return;
      await openStartPort(startPort);
    } catch (cause) {
      if (mounted.current) showBootError(cause);
    }
  }

  useEffect(() => {
    let active = true;
    void boot(session.startPort);
    const storage = session.browserStorage;
    if (!isPresent(storage)) {
      return () => {
        active = false;
      };
    }
    const updateStorage = (state: BrowserStorageState) => {
      if (!active) return;
      setBrowserStorageState(state);
      setStoredDrafts(state.storedDrafts);
    };
    updateStorage(storage.snapshot());
    const unsubscribe = storage.subscribe(updateStorage);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [session]);

  return {
    screen,
    bootError,
    storedConcept,
    storedDrafts,
    browserStorageState,
    setScreen,
    setStoredConcept,
    showUnsupportedTabs,
    showBootError,
    boot,
  };
}
