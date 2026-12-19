import { useEffect, useRef, useState } from "preact/hooks";
import { isRememberedStorageMode } from "../application/browser-storage-predicates.ts";
import {
  isBrowseOnlyBrowserTabStatus,
  isConflictBrowserTabStatus,
  isReadOnlyBrowserTabStatus,
  isUnsupportedBrowserTabStatus,
} from "../application/browser-tab-predicates.ts";
import { closeApplication } from "../application/shutdown-close.ts";
import { flushBeforePwaUpdate } from "../application/pwa-update-preparation.ts";
import { SCREEN } from "../constants/screens.ts";
import { CV_SHUTDOWN_GLOBAL } from "../constants/shutdown.ts";
import { errorText } from "../locales.ts";
import { publicSiteHomeHrefFromApp } from "../public-site.ts";
import { hasContent, isPresent, orElse, orUndefined } from "../guards.ts";
import { nativeConfirmWipe } from "../runtime/desktop/bindings-shutdown-port.ts";
import type {
  PwaReloadLocation,
  PwaUpdateController,
  PwaUpdateNoticeGateProps,
} from "../types/pwa.ts";
import type { SessionController } from "../types/application.ts";
import type {
  BrowserStorageCoordinator,
  BrowserStorageState,
  StoredDraftSummary,
} from "../types/browser-storage.ts";
import type { Locale } from "../types/locale.ts";
import type { ConceptFile } from "../types/session.ts";
import type { WizardScreen } from "../types/ui/screens.ts";
import type { StartPort } from "../types/ui/start.ts";
import type {
  AppSession,
  SaveFailedNoticeProps,
  StorageControlProps,
} from "../types/ui/wizard.ts";
import { withValue } from "./dom-events.ts";
import { BootErrorScreen, BootLoading } from "./boot-error-screen.tsx";
import { PwaUpdateNotice } from "./pwa-update-notice.tsx";
import { registerServiceWorkerUpdate } from "./register-service-worker.ts";
import { ScreenShell } from "./screen-shell.tsx";
import { DoneScreen } from "./done-screen.tsx";
import { PendingImportDialog } from "./pending-import-dialog.tsx";
import { registerLifecycleFlush } from "./lifecycle-flush.ts";
import { registerPageShowRefresh } from "./pageshow-refresh.ts";
import { ShutdownScreen } from "./shutdown-screen.tsx";
import { StartScreen } from "./start-screen.tsx";
import { TabConflictScreen } from "./tab-conflict-screen.tsx";
import { TabTakenOverNotice } from "./tab-taken-over-notice.tsx";
import { useBrowserTabOwnership } from "./use-browser-tab-ownership.ts";
import { usePdfImport } from "./use-pdf-import.ts";
import { registerUnloadGuard } from "./unload-guard.ts";
import { useStrings, useUiLocale } from "./locale-context.ts";
import { useCurrent } from "./use-current.ts";
import { Wizard } from "./wizard.tsx";
import { FieldError } from "./primitives/field-error.tsx";
import { createAppSession } from "./app-session.ts";

function storedWithAnswers(concept: ConceptFile | null): ConceptFile | null {
  return hasContent(concept?.answers) ? concept : null;
}

function conceptHasAnswers(controller: SessionController): boolean {
  return hasContent(controller.snapshot().concept?.answers);
}

function usesMemoryOnly(
  persistentByDefault: boolean,
  storageState: BrowserStorageState | null,
): boolean {
  return !persistentByDefault &&
    !isRememberedStorageMode(storageState?.storageMode);
}

function hasUnrememberedAnswers(
  controller: SessionController,
  browserStorage: BrowserStorageCoordinator | null,
): boolean {
  return conceptHasAnswers(controller) &&
    !isRememberedStorageMode(browserStorage?.snapshot().storageMode);
}

function isPwaUpdateNoticeVisible(
  available: boolean,
  dismissed: boolean,
  controller: PwaUpdateController | null,
): controller is PwaUpdateController {
  return available && !dismissed && isPresent(controller);
}

function shouldWarnBeforeUnload(
  controller: SessionController,
  browserStorage: BrowserStorageCoordinator | null,
  updateReloading: () => boolean,
): boolean {
  if (updateReloading()) return false;
  return hasUnrememberedAnswers(controller, browserStorage);
}

function canPreparePwaUpdate(
  controller: PwaUpdateController | null,
  preparing: boolean,
): controller is PwaUpdateController {
  return isPresent(controller) && !preparing;
}

function reloadPage(): void {
  (globalThis as { location?: PwaReloadLocation }).location?.reload();
}

function siteHrefFor(
  persistentByDefault: boolean,
  locale: Locale,
): string | undefined {
  return persistentByDefault ? undefined : publicSiteHomeHrefFromApp(locale);
}

async function clearPersistedConcept(session: AppSession): Promise<void> {
  session.saveCoordinator?.cancelPending();
  if (isPresent(session.browserStorage)) {
    await session.browserStorage.clearActiveStoredDraft();
    return;
  }
  await session.startPort?.clearConcept();
}

function pwaNoticeControllerFor(
  controller: PwaUpdateController | null,
  applyUpdate: () => void,
): PwaUpdateController | null {
  return isPresent(controller) ? { applyUpdate } : null;
}

function draftDiscarderFor(
  storage: BrowserStorageCoordinator | null,
  discard: (draftId: string) => Promise<void>,
): ((draftId: string) => Promise<void>) | undefined {
  return isPresent(storage) ? discard : undefined;
}

function storageControlsFor(
  state: BrowserStorageState | null,
  storage: BrowserStorageCoordinator | null,
): StorageControlProps | undefined {
  if (!isPresent(state)) return undefined;
  return {
    state,
    onRemember: () => storage?.chooseRemembered(),
    onTemporary: () => storage?.chooseTemporary(),
  };
}

function PwaUpdateNoticeGate(
  {
    available,
    dismissed,
    controller,
    sessionController,
    exportServices,
    busy,
    onDismiss,
  }: PwaUpdateNoticeGateProps,
) {
  if (!isPwaUpdateNoticeVisible(available, dismissed, controller)) return null;
  return (
    <PwaUpdateNotice
      controller={controller}
      sessionController={sessionController}
      exportServices={exportServices}
      busy={busy}
      onDismiss={onDismiss}
    />
  );
}

function SaveFailedNotice({ failed, text }: SaveFailedNoticeProps) {
  if (!failed) return null;
  return <FieldError>{text}</FieldError>;
}

export function WizardApp() {
  const { locale } = useUiLocale();
  const strings = useStrings();
  const stringsRef = useCurrent(strings);
  const [saveFailed, setSaveFailed] = useState(false);
  const [screen, setScreen] = useState<WizardScreen>(SCREEN.loading);
  const [bootError, setBootError] = useState<string | null>(null);
  const [storedConcept, setStoredConcept] = useState<ConceptFile | null>(null);
  const [storedDrafts, setStoredDrafts] = useState<StoredDraftSummary[]>([]);
  const [browserStorageState, setBrowserStorageState] = useState<
    BrowserStorageState | null
  >(null);
  const [shutdownError, setShutdownError] = useState<string | null>(null);
  const [entryNotice, setEntryNotice] = useState<string | null>(null);
  const [pwaUpdateAvailable, setPwaUpdateAvailable] = useState(false);
  const [pwaUpdateController, setPwaUpdateController] = useState<
    PwaUpdateController | null
  >(null);
  const [pwaUpdatePreparing, setPwaUpdatePreparing] = useState(false);
  const [pwaUpdateDismissed, setPwaUpdateDismissed] = useState(false);
  const pwaUpdateReloading = useRef(false);
  const pwaUpdatePreparingRef = useRef(false);
  const returnScreen = useRef<WizardScreen>(SCREEN.start);
  const [session] = useState(() => createAppSession(locale, setSaveFailed));

  useEffect(() => {
    session.controller.setLocale(locale);
  }, [locale, session]);

  const showUnsupportedTabs = () => {
    setBootError(stringsRef.current.tabs.unsupported);
    setScreen(SCREEN.bootError);
  };

  const tabOwnership = useBrowserTabOwnership({
    persistentByDefault: session.persistentByDefault,
    tabCoordinator: session.tabCoordinator,
    onUnsupported: showUnsupportedTabs,
  });

  const applyPwaUpdate = () => {
    if (
      !canPreparePwaUpdate(pwaUpdateController, pwaUpdatePreparingRef.current)
    ) {
      return;
    }
    pwaUpdatePreparingRef.current = true;
    setPwaUpdatePreparing(true);
    void flushBeforePwaUpdate(
      session.saveCoordinator?.saveNow,
      session.browserStorage?.settle,
    ).then(() => {
      pwaUpdateController.applyUpdate();
      pwaUpdatePreparingRef.current = false;
      setPwaUpdatePreparing(false);
    });
  };
  const pwaNoticeController = pwaNoticeControllerFor(
    pwaUpdateController,
    applyPwaUpdate,
  );
  const claimActivation = tabOwnership.claimActivation;
  const takeOverTab = tabOwnership.takeOver;
  const browseOnly = tabOwnership.browseOnly;
  const browserTabState = tabOwnership.state;
  const pdfImport = usePdfImport({
    controller: session.controller,
    photoPort: session.photo?.port ?? null,
    browserStorage: session.browserStorage,
    saveNow: session.saveCoordinator?.saveNow,
    claimActivation,
    onOpened: setEntryNotice,
    openWizard: () => setScreen(SCREEN.wizard),
  });
  const pendingImportDialog = (
    <PendingImportDialog
      pendingImport={pdfImport.pendingImport}
      error={pdfImport.pendingImportError}
      busy={pdfImport.pendingImportBusy}
      onContinue={pdfImport.continuePendingImport}
      onCancel={pdfImport.cancelPendingImport}
    />
  );

  useEffect(() => {
    const controller = registerServiceWorkerUpdate({
      onAvailable: () => setPwaUpdateAvailable(true),
      onControlled: () => {
        pwaUpdateReloading.current = true;
        reloadPage();
      },
    });
    setPwaUpdateController(controller);
  }, []);

  const boot = async (startPort: StartPort | null) => {
    setBootError(null);
    setScreen(SCREEN.loading);
    try {
      if (!session.persistentByDefault) {
        if (!isPresent(session.tabCoordinator)) {
          throw new Error(stringsRef.current.tabs.unsupported);
        }
        const tabStatus = await tabOwnership.detectConflict();
        if (isUnsupportedBrowserTabStatus(tabStatus)) {
          throw new Error(stringsRef.current.tabs.unsupported);
        }
      }
      if (isPresent(session.browserStorage)) {
        await session.browserStorage.refreshDrafts();
        setStoredConcept(null);
        setStoredDrafts(session.browserStorage.snapshot().storedDrafts);
        setScreen(SCREEN.start);
        return;
      }
      if (!isPresent(startPort)) {
        session.controller.startNewConcept();
        setScreen(SCREEN.wizard);
        return;
      }
      const loaded = storedWithAnswers(await startPort.loadConcept());
      if (!isPresent(loaded)) await startPort.clearConcept().catch(() => {});
      setStoredConcept(loaded);
      setScreen(SCREEN.start);
    } catch (cause) {
      setBootError(errorText(cause, stringsRef.current));
      setScreen(SCREEN.bootError);
    }
  };

  useEffect(() => {
    void boot(session.startPort);
    const cleanups: Array<() => void> = [];
    if (isPresent(session.browserStorage)) {
      const updateStorage = (state: BrowserStorageState) => {
        setBrowserStorageState(state);
        setStoredDrafts(state.storedDrafts);
      };
      updateStorage(session.browserStorage.snapshot());
      cleanups.push(session.browserStorage.subscribe(updateStorage));
    }
    const saveNow = session.saveCoordinator?.saveNow;
    if (isPresent(saveNow)) {
      cleanups.push(registerLifecycleFlush(globalThis, () => saveNow()));
    }
    cleanups.push(
      registerPageShowRefresh(globalThis, async () => {
        await session.browserStorage?.refreshDrafts();
      }),
    );
    if (!session.persistentByDefault) {
      cleanups.push(
        registerUnloadGuard(
          globalThis,
          () =>
            shouldWarnBeforeUnload(
              session.controller,
              session.browserStorage,
              () => pwaUpdateReloading.current,
            ),
        ),
      );
    }
    return () => {
      cleanups.forEach((cleanup) => cleanup());
      void session.tabCoordinator?.dispose();
    };
  }, [session]);

  useEffect(() => {
    if (!isPresent(session.shutdownPort)) return;
    const target = globalThis as Record<string, unknown>;
    target[CV_SHUTDOWN_GLOBAL] = () => {
      setShutdownError(null);
      setScreen((current: WizardScreen) => {
        if (current !== SCREEN.shutdown) returnScreen.current = current;
        return SCREEN.shutdown;
      });
    };
    return () => {
      delete target[CV_SHUTDOWN_GLOBAL];
    };
  }, [session]);

  const closeWith = async (clear: boolean) => {
    const port = session.shutdownPort;
    if (!isPresent(port)) return;
    setShutdownError(null);
    const result = await closeApplication({
      close: (wipe) => port.close(wipe),
      clearStoredConcept: () => clearPersistedConcept(session),
      saveNow: session.saveCoordinator?.saveNow,
      confirmWipe: nativeConfirmWipe() ?? undefined,
      confirmQuestion: strings.shutdown.confirmQuestion,
    }, clear);
    if (!result.closed) {
      setShutdownError(
        strings.shutdown.failedText(errorText(result.cause, strings)),
      );
    }
  };

  const backFromShutdown = () => {
    setShutdownError(null);
    setScreen(returnScreen.current);
  };

  const startFresh = async () => {
    const activate = async () => {
      if (isPresent(session.browserStorage)) {
        await session.browserStorage.prepareNewDraft();
      } else if (isPresent(session.startPort)) {
        await session.startPort.clearConcept();
      }
      setStoredConcept(null);
      setEntryNotice(null);
      session.controller.startNewConcept();
      setScreen(SCREEN.wizard);
    };
    if (await claimActivation(activate)) await activate();
  };

  const resumeStored = async (draftId?: string) => {
    const resumeBrowserDraft = async (
      storage: BrowserStorageCoordinator,
      id: string,
    ) => {
      try {
        const concept = await storage.resumeStoredDraft(id);
        if (isPresent(concept)) setScreen(SCREEN.wizard);
      } catch (cause) {
        setBootError(errorText(cause, stringsRef.current));
        setScreen(SCREEN.bootError);
      }
    };
    const activate = async () => {
      setEntryNotice(null);
      const storage = session.browserStorage;
      if (isPresent(storage)) {
        if (isPresent(draftId)) {
          await resumeBrowserDraft(storage, draftId);
          return;
        }
      }
      if (!isPresent(storedConcept)) return;
      session.controller.adoptConcept(storedConcept);
      setScreen(SCREEN.wizard);
    };
    if (await claimActivation(activate)) await activate();
  };

  const discardStoredDraft = async (draftId: string) => {
    const activate = async () => {
      try {
        await session.browserStorage?.discardStoredDraft(draftId);
      } finally {
        await session.tabCoordinator?.releaseActive();
      }
    };
    if (await claimActivation(activate)) await activate();
  };

  const exitToStart = async () => {
    if (usesMemoryOnly(session.persistentByDefault, browserStorageState)) {
      await session.browserStorage?.prepareNewDraft();
      session.controller.clearConcept();
    } else {
      await session.saveCoordinator?.saveNow();
      setStoredConcept(
        storedWithAnswers(session.controller.snapshot().concept),
      );
    }
    await session.tabCoordinator?.releaseActive();
    setScreen(SCREEN.start);
  };

  const exitAfterTakeover = async () => {
    await session.browserStorage?.prepareNewDraft();
    session.controller.clearConcept();
    setStoredConcept(null);
    setEntryNotice(null);
    setScreen(SCREEN.start);
  };

  const startPort = session.startPort;
  const finish = isPresent(startPort)
    ? {
      clearStoredConcept: () => clearPersistedConcept(session),
      onFinished: () => {
        const complete = () => {
          setStoredConcept(null);
          session.controller.clearConcept();
          setScreen(SCREEN.done);
        };
        const release = session.tabCoordinator?.releaseActive() ??
          Promise.resolve();
        void release.catch(() => undefined).then(complete);
      },
    }
    : undefined;

  if (screen === SCREEN.loading) {
    return (
      <ScreenShell>
        <BootLoading />
      </ScreenShell>
    );
  }
  if (screen === SCREEN.bootError) {
    return (
      <ScreenShell>
        <BootErrorScreen
          message={orElse(bootError, "")}
          onRetry={withValue(session.startPort, boot)}
        />
      </ScreenShell>
    );
  }
  if (screen === SCREEN.done) {
    return (
      <>
        <ScreenShell>
          <DoneScreen onNew={startFresh} onOpenPdf={pdfImport.openPdf} />
        </ScreenShell>
        {pendingImportDialog}
      </>
    );
  }
  if (screen === SCREEN.shutdown) {
    return (
      <>
        <ScreenShell>
          <ShutdownScreen
            hasAnswers={conceptHasAnswers(session.controller)}
            error={shutdownError}
            onClose={closeWith}
            onBack={backFromShutdown}
          />
        </ScreenShell>
      </>
    );
  }
  if (screen === SCREEN.start) {
    if (isConflictBrowserTabStatus(browserTabState?.status)) {
      return (
        <ScreenShell>
          <TabConflictScreen
            onTakeOver={takeOverTab}
            onBrowseOnly={browseOnly}
          />
        </ScreenShell>
      );
    }
    return (
      <>
        <ScreenShell>
          <StartScreen
            storedConcept={storedConcept}
            storedDrafts={storedDrafts}
            readOnly={isBrowseOnlyBrowserTabStatus(browserTabState?.status)}
            siteHref={siteHrefFor(session.persistentByDefault, locale)}
            webRuntime={!session.persistentByDefault}
            stepCount={session.controller.snapshot().questions.steps.length}
            onNew={startFresh}
            onResume={resumeStored}
            onDiscardDraft={draftDiscarderFor(
              session.browserStorage,
              discardStoredDraft,
            )}
            onTakeOver={takeOverTab}
            onOpenPdf={pdfImport.openPdf}
          />
        </ScreenShell>
        {pendingImportDialog}
      </>
    );
  }
  const exportServices = orUndefined(session.exportServices);
  return (
    <>
      <PwaUpdateNoticeGate
        available={pwaUpdateAvailable}
        dismissed={pwaUpdateDismissed}
        controller={pwaNoticeController}
        sessionController={session.controller}
        exportServices={exportServices}
        busy={pwaUpdatePreparing}
        onDismiss={withValue(true, setPwaUpdateDismissed)}
      />
      <SaveFailedNotice
        failed={saveFailed}
        text={strings.wizard.saveFailedNotice}
      />
      <TabTakenOverNotice
        status={browserTabState?.status}
        concept={session.controller.snapshot().concept}
        exportServices={exportServices}
        onExit={exitAfterTakeover}
      />
      <div
        class="app-host"
        inert={isReadOnlyBrowserTabStatus(browserTabState?.status)}
      >
        <Wizard
          controller={session.controller}
          saveNow={session.saveCoordinator?.saveNow}
          backToStart={{
            needsConfirmation: usesMemoryOnly(
              session.persistentByDefault,
              browserStorageState,
            ),
            onExit: exitToStart,
          }}
          siteHref={siteHrefFor(session.persistentByDefault, locale)}
          arrivalNotice={entryNotice}
          photo={orUndefined(session.photo)}
          preview={orUndefined(session.preview)}
          exportServices={exportServices}
          finish={finish}
          storage={storageControlsFor(
            browserStorageState,
            session.browserStorage,
          )}
        />
      </div>
    </>
  );
}
