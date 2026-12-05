import { useEffect, useRef, useState } from "preact/hooks";
import { createSaveCoordinator } from "../application/save-coordinator.ts";
import { createSessionController } from "../application/session-controller.ts";
import { closeApplication } from "../application/shutdown-close.ts";
import { SCREEN } from "../constants/screens.ts";
import {
  CV_SHUTDOWN_GLOBAL,
  shutdownFailedText,
} from "../constants/shutdown.ts";
import { WIZARD_COPY } from "../constants/wizard.ts";
import { hasContent, isError, isPresent } from "../guards.ts";
import { defaultQuestions } from "../questions.ts";
import { createBindingsSavePort } from "../runtime/desktop/bindings-save-port.ts";
import {
  createBindingsShutdownPort,
  nativeConfirmWipe,
} from "../runtime/desktop/bindings-shutdown-port.ts";
import { createBindingsStartPort } from "../runtime/desktop/bindings-start-port.ts";
import { createBrowserStartPort } from "../runtime/browser/browser-start-port.ts";
import type {
  SaveCoordinator,
  SessionController,
} from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";
import type { WizardScreen } from "../types/ui/screens.ts";
import type { StartPort } from "../types/ui/start.ts";
import { APP_VERSION } from "../version.ts";
import { BootErrorScreen, BootLoading } from "./boot-error-screen.tsx";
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

function lacksPersistence(saveCoordinator: SaveCoordinator | null): boolean {
  return !isPresent(saveCoordinator);
}

function conceptHasAnswers(controller: SessionController): boolean {
  return hasContent(controller.snapshot().concept?.answers);
}

export function WizardApp() {
  const [saveFailed, setSaveFailed] = useState(false);
  const [screen, setScreen] = useState<WizardScreen>(SCREEN.loading);
  const [bootError, setBootError] = useState<string | null>(null);
  const [storedConcept, setStoredConcept] = useState<ConceptFile | null>(null);
  const [shutdownError, setShutdownError] = useState<string | null>(null);
  const [entryNotice, setEntryNotice] = useState<string | null>(null);
  const returnScreen = useRef<WizardScreen>(SCREEN.start);
  const [session] = useState(() => {
    const questions = defaultQuestions();
    const controller: SessionController = createSessionController({
      questions,
      appVersion: APP_VERSION,
    });
    const savePort = createBindingsSavePort();
    const saveCoordinator: SaveCoordinator | null = isPresent(savePort)
      ? createSaveCoordinator({
        controller,
        savePort,
        onSaved: () => setSaveFailed(false),
        onError: () => setSaveFailed(true),
      })
      : null;
    const runtimeServices = createWizardRuntimeServices(questions);
    return {
      controller,
      saveCoordinator,
      startPort: createBindingsStartPort() ?? createBrowserStartPort(),
      shutdownPort: createBindingsShutdownPort(),
      photo: runtimeServices.photo,
      preview: runtimeServices.preview,
      exportServices: runtimeServices.exportServices,
    };
  });

  const boot = async (startPort: StartPort | null) => {
    setBootError(null);
    setScreen(SCREEN.loading);
    if (!isPresent(startPort)) {
      session.controller.startNewConcept();
      setScreen(SCREEN.wizard);
      return;
    }
    try {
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
    const saveNow = session.saveCoordinator?.saveNow;
    if (isPresent(saveNow)) {
      cleanups.push(registerLifecycleFlush(globalThis, () => saveNow()));
    }
    if (lacksPersistence(session.saveCoordinator)) {
      cleanups.push(
        registerUnloadGuard(
          globalThis,
          () => conceptHasAnswers(session.controller),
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
    if (isPresent(session.startPort)) await session.startPort.clearConcept();
    setStoredConcept(null);
    setEntryNotice(null);
    session.controller.startNewConcept();
    setScreen(SCREEN.wizard);
  };

  const resumeStored = () => {
    if (!isPresent(storedConcept)) return;
    setEntryNotice(null);
    session.controller.adoptConcept(storedConcept);
    setScreen(SCREEN.wizard);
  };

  const openPdf = async (bytes: Uint8Array) => {
    const { importPdfDraft } = await import("../application/pdf-import.ts");
    const concept = await importPdfDraft(bytes, {
      photoPort: session.photo?.port ?? null,
    });
    session.controller.adoptConcept(concept);
    await session.saveCoordinator?.saveNow();
    setEntryNotice(WIZARD_COPY.pdfOpenedNotice);
    setScreen(SCREEN.wizard);
  };

  const exitToStart = async () => {
    if (lacksPersistence(session.saveCoordinator)) {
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
      clearStoredConcept: () => startPort.clearConcept(),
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
    return <DoneScreen onNew={() => void startFresh()} onOpenPdf={openPdf} />;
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
        onNew={startFresh}
        onResume={resumeStored}
        onOpenPdf={openPdf}
      />
    );
  }
  return (
    <>
      {saveFailed
        ? <p class="field-error" role="alert">{WIZARD_COPY.saveFailedNotice}</p>
        : null}
      <Wizard
        controller={session.controller}
        saveNow={session.saveCoordinator?.saveNow}
        backToStart={{
          needsConfirmation: lacksPersistence(session.saveCoordinator),
          onExit: exitToStart,
        }}
        arrivalNotice={entryNotice}
        photo={session.photo ?? undefined}
        preview={session.preview ?? undefined}
        exportServices={session.exportServices ?? undefined}
        finish={finish}
      />
    </>
  );
}
