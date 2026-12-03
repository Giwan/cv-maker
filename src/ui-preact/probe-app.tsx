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
import { createBindingsExportPort } from "../runtime/desktop/bindings-export-port.ts";
import { createBindingsPhotoPort } from "../runtime/desktop/bindings-photo-port.ts";
import { createBindingsRenderPort } from "../runtime/desktop/bindings-render-port.ts";
import { createBindingsSavePort } from "../runtime/desktop/bindings-save-port.ts";
import {
  createBindingsShutdownPort,
  nativeConfirmWipe,
} from "../runtime/desktop/bindings-shutdown-port.ts";
import { createBindingsStartPort } from "../runtime/desktop/bindings-start-port.ts";
import type {
  SaveCoordinator,
  SessionController,
} from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";
import type { PhotoServices } from "../types/ui/fields.ts";
import type { PreviewServices } from "../types/ui/preview.ts";
import type { ExportServices } from "../types/ui/export.ts";
import type { ProbeScreen } from "../types/ui/screens.ts";
import type { StartPort } from "../types/ui/start.ts";
import { APP_VERSION } from "../version.ts";
import { BootErrorScreen, BootLoading } from "./boot-error-screen.tsx";
import { DoneScreen } from "./done-screen.tsx";
import { registerLifecycleFlush } from "./lifecycle-flush.ts";
import { browserObjectUrls } from "./object-urls.ts";
import { ShutdownScreen } from "./shutdown-screen.tsx";
import { StartScreen } from "./start-screen.tsx";
import { WizardSlice } from "./wizard-slice.tsx";

function probePhotoServices(): PhotoServices | null {
  const port = createBindingsPhotoPort();
  const urls = browserObjectUrls();
  if (!isPresent(port) || !isPresent(urls)) return null;
  return { port, urls };
}

function probePreviewServices(): PreviewServices | null {
  const port = createBindingsRenderPort();
  const urls = browserObjectUrls();
  if (!isPresent(port) || !isPresent(urls)) return null;
  return { port, urls };
}

function probeExportServices(): ExportServices | null {
  const port = createBindingsExportPort();
  if (!isPresent(port)) return null;
  return { port };
}

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

function storedWithAnswers(concept: ConceptFile | null): ConceptFile | null {
  return hasContent(concept?.answers) ? concept : null;
}

export function ProbeApp() {
  const [saveFailed, setSaveFailed] = useState(false);
  const [screen, setScreen] = useState<ProbeScreen>(SCREEN.loading);
  const [bootError, setBootError] = useState<string | null>(null);
  const [storedConcept, setStoredConcept] = useState<ConceptFile | null>(null);
  const [shutdownError, setShutdownError] = useState<string | null>(null);
  const returnScreen = useRef<ProbeScreen>(SCREEN.start);
  const [session] = useState(() => {
    const controller: SessionController = createSessionController({
      questions: defaultQuestions(),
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
    return {
      controller,
      saveCoordinator,
      startPort: createBindingsStartPort(),
      shutdownPort: createBindingsShutdownPort(),
      photo: probePhotoServices(),
      preview: probePreviewServices(),
      exportServices: probeExportServices(),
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
    const saveNow = session.saveCoordinator?.saveNow;
    if (!isPresent(saveNow)) return;
    return registerLifecycleFlush(globalThis, () => saveNow());
  }, [session]);

  useEffect(() => {
    if (!isPresent(session.shutdownPort)) return;
    const target = globalThis as Record<string, unknown>;
    target[CV_SHUTDOWN_GLOBAL] = () => {
      setShutdownError(null);
      setScreen((current: ProbeScreen) => {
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
    session.controller.startNewConcept();
    setScreen(SCREEN.wizard);
  };

  const resumeStored = () => {
    if (!isPresent(storedConcept)) return;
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
    setScreen(SCREEN.wizard);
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
    return <DoneScreen onNew={() => void startFresh()} />;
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
      <WizardSlice
        controller={session.controller}
        saveNow={session.saveCoordinator?.saveNow}
        photo={session.photo ?? undefined}
        preview={session.preview ?? undefined}
        exportServices={session.exportServices ?? undefined}
        finish={finish}
      />
    </>
  );
}
