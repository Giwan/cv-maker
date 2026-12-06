import { useEffect, useRef, useState } from "preact/hooks";
import { createSaveCoordinator } from "../application/save-coordinator.ts";
import { createSessionController } from "../application/session-controller.ts";
import { closeApplication } from "../application/shutdown-close.ts";
import { STORAGE_MODE } from "../constants/browser-storage.ts";
import { SCREEN } from "../constants/screens.ts";
import {
  CV_SHUTDOWN_GLOBAL,
  shutdownFailedText,
} from "../constants/shutdown.ts";
import { WIZARD_COPY } from "../constants/wizard.ts";
import { hasContent, isError, isPresent } from "../guards.ts";
import { defaultQuestions } from "../questions.ts";
import {
  createIndexedDbDraftStore,
  hasIndexedDb,
} from "../runtime/browser/browser-draft-store.ts";
import { createBrowserStartPort } from "../runtime/browser/browser-start-port.ts";
import { createBrowserStorageCoordinator } from "../runtime/browser/browser-storage-coordinator.ts";
import { createBrowserPersistencePort } from "../runtime/browser/browser-persistence-port.ts";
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
import type {
  BrowserStorageCoordinator,
  BrowserStorageState,
  StoredDraftSummary,
} from "../types/browser-storage.ts";
import type { ConceptFile } from "../types/session.ts";
import type { WizardScreen } from "../types/ui/screens.ts";
import type { StartPort } from "../types/ui/start.ts";
import { APP_VERSION } from "../version.ts";
import { BootErrorScreen, BootLoading } from "./boot-error-screen.tsx";
import { PwaUpdateNotice } from "./pwa-update-notice.tsx";
import { registerServiceWorkerUpdate } from "./register-service-worker.ts";
import { DoneScreen } from "./done-screen.tsx";
import { registerLifecycleFlush } from "./lifecycle-flush.ts";
import { ShutdownScreen } from "./shutdown-screen.tsx";
import { StartScreen } from "./start-screen.tsx";
import { registerUnloadGuard } from "./unload-guard.ts";
import { Wizard } from "./wizard.tsx";
import { createWizardRuntimeServices } from "./wizard-services.ts";

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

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
    storageState?.storageMode !== STORAGE_MODE.remembered;
}

function reloadPage(): void {
  (globalThis as { location?: PwaReloadLocation }).location?.reload();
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
): BrowserStorageCoordinator | null {
  if (!isPresent(photoPort) || !hasIndexedDb()) return null;
  return createBrowserStorageCoordinator({
    controller,
    store: createIndexedDbDraftStore(),
    photoPort,
    persistencePort: createBrowserPersistencePort(),
    appVersion: APP_VERSION,
  });
}

export function WizardApp() {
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
  const returnScreen = useRef<WizardScreen>(SCREEN.start);
  const [session] = useState(() => {
    const questions = defaultQuestions();
    const controller: SessionController = createSessionController({
      questions,
      appVersion: APP_VERSION,
    });
    const desktopSavePort = createBindingsSavePort();
    const persistentByDefault = isPresent(desktopSavePort);
    const runtimeServices = createWizardRuntimeServices(questions);
    const browserStorage = createBrowserStorage(
      controller,
      browserPhotoPortOf(runtimeServices.photo, persistentByDefault),
    );
    const browserSavePort = isPresent(browserStorage)
      ? { save: () => browserStorage.saveNow() }
      : null;
    const savePort = desktopSavePort ?? browserSavePort;
    const saveCoordinator: SaveCoordinator | null = isPresent(savePort)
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
      startPort: createBindingsStartPort() ?? createBrowserStartPort(),
      shutdownPort: createBindingsShutdownPort(),
      photo: runtimeServices.photo,
      preview: runtimeServices.preview,
      exportServices: runtimeServices.exportServices,
    };
  });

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
      setBootError(errorMessage(cause));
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
    if (!session.persistentByDefault) {
      cleanups.push(
        registerUnloadGuard(
          globalThis,
          () =>
            conceptHasAnswers(session.controller) &&
            session.browserStorage?.snapshot().storageMode !==
              STORAGE_MODE.remembered,
        ),
      );
    }
    return () => cleanups.forEach((cleanup) => cleanup());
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
    }, clear);
    if (!result.closed) {
      setShutdownError(shutdownFailedText(result.error ?? ""));
    }
  };

  const backFromShutdown = () => {
    setShutdownError(null);
    setScreen(returnScreen.current);
  };

  const startFresh = async () => {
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

  const resumeStored = async (draftId?: string) => {
    setEntryNotice(null);
    if (isPresent(session.browserStorage) && isPresent(draftId)) {
      try {
        const concept = await session.browserStorage.resumeStoredDraft(draftId);
        if (isPresent(concept)) setScreen(SCREEN.wizard);
      } catch (cause) {
        setBootError(errorMessage(cause));
        setScreen(SCREEN.bootError);
      }
      return;
    }
    if (!isPresent(storedConcept)) return;
    session.controller.adoptConcept(storedConcept);
    setScreen(SCREEN.wizard);
  };

  const openPdf = async (bytes: Uint8Array) => {
    const { importPdfDraft } = await import("../application/pdf-import.ts");
    const concept = await importPdfDraft(bytes, {
      photoPort: session.photo?.port ?? null,
    });
    await session.browserStorage?.prepareImportedDraft();
    session.controller.adoptConcept(concept);
    await session.saveCoordinator?.saveNow();
    setEntryNotice(WIZARD_COPY.pdfOpenedNotice);
    setScreen(SCREEN.wizard);
  };

  const exitToStart = async () => {
    if (usesMemoryOnly(session.persistentByDefault, browserStorageState)) {
      await session.browserStorage?.prepareNewDraft();
      session.controller.clearConcept();
      setScreen(SCREEN.start);
      return;
    }
    await session.saveCoordinator?.saveNow();
    setStoredConcept(storedWithAnswers(session.controller.snapshot().concept));
    setScreen(SCREEN.start);
  };

  const startPort = session.startPort;
  const finish = isPresent(startPort)
    ? {
      clearStoredConcept: async () => {
        if (isPresent(session.browserStorage)) {
          await session.browserStorage.clearActiveStoredDraft();
          return;
        }
        await startPort.clearConcept();
      },
      onFinished: () => {
        setStoredConcept(null);
        session.controller.clearConcept();
        setScreen(SCREEN.done);
      },
    }
    : undefined;

  if (screen === SCREEN.loading) return <BootLoading />;
  if (screen === SCREEN.bootError) {
    return (
      <BootErrorScreen
        message={bootError ?? ""}
        onRetry={() => void boot(session.startPort)}
      />
    );
  }
  if (screen === SCREEN.done) {
    return <DoneScreen onNew={startFresh} onOpenPdf={openPdf} />;
  }
  if (screen === SCREEN.shutdown) {
    return (
      <ShutdownScreen
        hasAnswers={hasContent(session.controller.snapshot().concept?.answers)}
        error={shutdownError}
        onClose={(clear) => void closeWith(clear)}
        onBack={backFromShutdown}
      />
    );
  }
  if (screen === SCREEN.start) {
    return (
      <StartScreen
        storedConcept={storedConcept}
        storedDrafts={storedDrafts}
        onNew={startFresh}
        onResume={resumeStored}
        onDiscardDraft={session.browserStorage?.discardStoredDraft}
        onOpenPdf={openPdf}
      />
    );
  }
  return (
    <>
      {pwaUpdateAvailable && isPresent(pwaUpdateController)
        ? <PwaUpdateNotice controller={pwaUpdateController} />
        : null}
      {saveFailed
        ? <p class="field-error" role="alert">{WIZARD_COPY.saveFailedNotice}</p>
        : null}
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
    </>
  );
}
