import { useEffect, useRef, useState } from "preact/hooks";
import { isRememberedStorageMode } from "../application/browser-storage-predicates.ts";
import {
  isBrowseOnlyBrowserTabStatus,
  isConflictBrowserTabStatus,
  isReadOnlyBrowserTabStatus,
  isUnsupportedBrowserTabStatus,
  isWritableBrowserTabStatus,
} from "../application/browser-tab-predicates.ts";
import { createSaveCoordinator } from "../application/save-coordinator.ts";
import { createSessionController } from "../application/session-controller.ts";
import { closeApplication } from "../application/shutdown-close.ts";
import { flushBeforePwaUpdate } from "../application/pwa-update-preparation.ts";
import { SCREEN } from "../constants/screens.ts";
import { CV_SHUTDOWN_GLOBAL } from "../constants/shutdown.ts";
import { errorText } from "../locales.ts";
import { publicSiteHomeHrefFromApp } from "../public-site.ts";
import { hasContent, isPresent } from "../guards.ts";
import { defaultQuestions } from "../questions.ts";
import {
  createIndexedDbDraftStore,
  hasIndexedDb,
} from "../runtime/browser/browser-draft-store.ts";
import { createBrowserStartPort } from "../runtime/browser/browser-start-port.ts";
import { createBrowserStorageCoordinator } from "../runtime/browser/browser-storage-coordinator.ts";
import { createBrowserPersistencePort } from "../runtime/browser/browser-persistence-port.ts";
import { createBrowserTabChannel } from "../runtime/browser/browser-tab-channel.ts";
import { createBrowserTabCoordinator } from "../runtime/browser/browser-tab-coordinator.ts";
import { createBrowserTabLock } from "../runtime/browser/browser-tab-lock.ts";
import { createBindingsSavePort } from "../runtime/desktop/bindings-save-port.ts";
import {
  createBindingsShutdownPort,
  nativeConfirmWipe,
} from "../runtime/desktop/bindings-shutdown-port.ts";
import { createBindingsStartPort } from "../runtime/desktop/bindings-start-port.ts";
import type {
  BrowserPhotoPort,
  SaveCoordinator,
  SessionController,
} from "../types/application.ts";
import type { PwaReloadLocation, PwaUpdateController } from "../types/pwa.ts";
import type { BrowserTabCoordinator } from "../types/browser-tabs.ts";
import type {
  BrowserStorageCoordinator,
  BrowserStorageState,
  StoredDraftSummary,
} from "../types/browser-storage.ts";
import type { Locale } from "../types/locale.ts";
import type { ConceptFile } from "../types/session.ts";
import type { WizardScreen } from "../types/ui/screens.ts";
import type { StartPort } from "../types/ui/start.ts";
import { APP_VERSION } from "../version.ts";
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
import { createWizardRuntimeServices } from "./wizard-services.ts";
import { FieldError } from "./primitives/field-error.tsx";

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

function reloadPage(): void {
  (globalThis as { location?: PwaReloadLocation }).location?.reload();
}

function siteHrefFor(
  persistentByDefault: boolean,
  locale: Locale,
): string | undefined {
  return persistentByDefault ? undefined : publicSiteHomeHrefFromApp(locale);
}

function browserPhotoPortOf(
  photo: { port: unknown } | null,
  persistentByDefault: boolean,
): BrowserPhotoPort | null {
  if (persistentByDefault || !isPresent(photo)) return null;
  return photo.port as BrowserPhotoPort;
}

function createBrowserStorage(
  controller: SessionController,
  photoPort: BrowserPhotoPort | null,
  tabCoordinator: BrowserTabCoordinator | null,
): BrowserStorageCoordinator | null {
  if (!isPresent(photoPort) || !hasIndexedDb()) return null;
  return createBrowserStorageCoordinator({
    controller,
    store: createIndexedDbDraftStore(),
    photoPort,
    persistencePort: createBrowserPersistencePort(),
    appVersion: APP_VERSION,
    writerSessionId: () => tabCoordinator?.snapshot().sessionId ?? null,
    canWrite: () =>
      isPresent(tabCoordinator) &&
      isWritableBrowserTabStatus(tabCoordinator.snapshot().status),
  });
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
  const returnScreen = useRef<WizardScreen>(SCREEN.start);
  const [session] = useState(() => {
    const questions = defaultQuestions();
    const controller: SessionController = createSessionController({
      questions,
      appVersion: APP_VERSION,
      locale,
    });
    const desktopSavePort = createBindingsSavePort();
    const persistentByDefault = isPresent(desktopSavePort);
    const view = () => {
      const snapshot = controller.snapshot();
      return { questions: snapshot.questions, locale: snapshot.locale };
    };
    const runtimeServices = createWizardRuntimeServices(view);
    let saveCoordinator: SaveCoordinator | null = null;
    const tabChannel = persistentByDefault ? null : createBrowserTabChannel();
    const tabCoordinator = isPresent(tabChannel)
      ? createBrowserTabCoordinator({
        lock: createBrowserTabLock(),
        channel: tabChannel,
        flushPendingWrites: async () => {
          await saveCoordinator?.saveNow();
        },
      })
      : null;
    const browserStorage = createBrowserStorage(
      controller,
      browserPhotoPortOf(runtimeServices.photo, persistentByDefault),
      tabCoordinator,
    );
    const browserSavePort = isPresent(browserStorage)
      ? { save: () => browserStorage.saveNow() }
      : null;
    const savePort = desktopSavePort ?? browserSavePort;
    saveCoordinator = isPresent(savePort)
      ? createSaveCoordinator({
        controller,
        savePort,
        onSaved: () => setSaveFailed(false),
        onError: () => setSaveFailed(true),
      })
      : null;
    return {
      controller,
      saveCoordinator,
      persistentByDefault,
      browserStorage,
      tabCoordinator,
      startPort: createBindingsStartPort() ?? createBrowserStartPort(),
      shutdownPort: createBindingsShutdownPort(),
      photo: runtimeServices.photo,
      preview: runtimeServices.preview,
      exportServices: runtimeServices.exportServices,
    };
  });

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
    if (!isPresent(pwaUpdateController) || pwaUpdatePreparing) return;
    setPwaUpdatePreparing(true);
    void flushBeforePwaUpdate(
      session.saveCoordinator?.saveNow,
      session.browserStorage?.settle,
    ).then(() => {
      pwaUpdateController.applyUpdate();
      setPwaUpdatePreparing(false);
    });
  };
  const pwaNoticeController: PwaUpdateController | null = isPresent(
      pwaUpdateController,
    )
    ? { applyUpdate: applyPwaUpdate }
    : null;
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
  const openPdf = pdfImport.openPdf;
  const pendingImportDialog = (
    <PendingImportDialog
      pendingImport={pdfImport.pendingImport}
      error={pdfImport.pendingImportError}
      busy={pdfImport.pendingImportBusy}
      onContinue={() => void pdfImport.continuePendingImport()}
      onCancel={pdfImport.cancelPendingImport}
    />
  );

  useEffect(() => {
    const controller = registerServiceWorkerUpdate({
      onAvailable: () => setPwaUpdateAvailable(true),
      onControlled: reloadPage,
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
            hasUnrememberedAnswers(session.controller, session.browserStorage),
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
      clearStoredConcept: async () => {
        session.saveCoordinator?.cancelPending();
        if (isPresent(session.browserStorage)) {
          await session.browserStorage.clearActiveStoredDraft();
          return;
        }
        if (isPresent(session.startPort)) {
          await session.startPort.clearConcept();
        }
      },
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
    const activate = async () => {
      setEntryNotice(null);
      if (isPresent(session.browserStorage) && isPresent(draftId)) {
        try {
          const concept = await session.browserStorage.resumeStoredDraft(
            draftId,
          );
          if (isPresent(concept)) setScreen(SCREEN.wizard);
        } catch (cause) {
          setBootError(errorText(cause, stringsRef.current));
          setScreen(SCREEN.bootError);
        }
        return;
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
      clearStoredConcept: async () => {
        session.saveCoordinator?.cancelPending();
        if (isPresent(session.browserStorage)) {
          await session.browserStorage.clearActiveStoredDraft();
          return;
        }
        await startPort.clearConcept();
      },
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
          message={bootError ?? ""}
          onRetry={() => void boot(session.startPort)}
        />
      </ScreenShell>
    );
  }
  if (screen === SCREEN.done) {
    return (
      <>
        <ScreenShell>
          <DoneScreen onNew={startFresh} onOpenPdf={openPdf} />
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
            hasAnswers={hasContent(
              session.controller.snapshot().concept?.answers,
            )}
            error={shutdownError}
            onClose={(clear) => void closeWith(clear)}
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
            onDiscardDraft={isPresent(session.browserStorage)
              ? discardStoredDraft
              : undefined}
            onTakeOver={takeOverTab}
            onOpenPdf={openPdf}
          />
        </ScreenShell>
        {pendingImportDialog}
      </>
    );
  }
  return (
    <>
      {pwaUpdateAvailable && isPresent(pwaNoticeController)
        ? (
          <PwaUpdateNotice
            controller={pwaNoticeController}
            busy={pwaUpdatePreparing}
          />
        )
        : null}
      {saveFailed
        ? <FieldError>{strings.wizard.saveFailedNotice}</FieldError>
        : null}
      {isReadOnlyBrowserTabStatus(browserTabState?.status)
        ? (
          <TabTakenOverNotice
            concept={session.controller.snapshot().concept}
            exportServices={session.exportServices ?? undefined}
            onExit={exitAfterTakeover}
          />
        )
        : null}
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
          photo={session.photo ?? undefined}
          preview={session.preview ?? undefined}
          exportServices={session.exportServices ?? undefined}
          finish={finish}
          storage={isPresent(browserStorageState)
            ? {
              state: browserStorageState,
              onRemember: () => session.browserStorage?.chooseRemembered(),
              onTemporary: () => session.browserStorage?.chooseTemporary(),
            }
            : undefined}
        />
      </div>
    </>
  );
}
