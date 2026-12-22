import { isWritableBrowserTabStatus } from "../application/browser-tab-predicates.ts";
import { createSaveCoordinator } from "../application/save-coordinator.ts";
import { createSessionController } from "../application/session-controller.ts";
import { isPresent, orElse } from "../guards.ts";
import { defaultQuestions } from "../questions.ts";
import { APP_VERSION } from "../version.ts";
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
import {
  assertRuntimeCapabilities,
  desktopBindings,
} from "../runtime/detect-runtime.ts";
import { createBindingsSavePort } from "../runtime/desktop/bindings-save-port.ts";
import { createBindingsShutdownPort } from "../runtime/desktop/bindings-shutdown-port.ts";
import { createBindingsStartPort } from "../runtime/desktop/bindings-start-port.ts";
import type {
  BrowserPhotoPort,
  SaveCoordinator,
  SessionController,
} from "../types/application.ts";
import type { BrowserTabCoordinator } from "../types/browser-tabs.ts";
import type { Locale } from "../types/locale.ts";
import type { RuntimeComposition } from "../types/runtime.ts";
import type { AppSession, AppSessionFactory } from "../types/ui/wizard.ts";
import { createWizardRuntimeServices } from "./wizard-services.ts";

function browserPhotoPortOf(
  photo: { port: unknown } | null,
  persistentByDefault: boolean,
): BrowserPhotoPort | null {
  if (persistentByDefault) return null;
  if (!isPresent(photo)) return null;
  return photo.port as BrowserPhotoPort;
}

function tabCoordinatorCanWrite(
  coordinator: BrowserTabCoordinator | null,
): boolean {
  return isPresent(coordinator) &&
    isWritableBrowserTabStatus(coordinator.snapshot().status);
}

function createBrowserStorage(
  controller: SessionController,
  photoPort: BrowserPhotoPort | null,
  tabCoordinator: BrowserTabCoordinator | null,
) {
  if (!isPresent(photoPort)) return null;
  if (!hasIndexedDb()) return null;
  return createBrowserStorageCoordinator({
    controller,
    store: createIndexedDbDraftStore(),
    photoPort,
    persistencePort: createBrowserPersistencePort(),
    appVersion: APP_VERSION,
    writerSessionId: () => tabCoordinator?.snapshot().sessionId ?? null,
    canWrite: () => tabCoordinatorCanWrite(tabCoordinator),
  });
}

export function createAppSession(
  locale: Locale,
  onSaveState: (failed: boolean) => void,
  runtime: RuntimeComposition,
): AppSession {
  assertRuntimeCapabilities(runtime);
  const bindings = desktopBindings(runtime);
  const persistentByDefault = isPresent(bindings);
  const controller: SessionController = createSessionController({
    questions: defaultQuestions(),
    appVersion: APP_VERSION,
    locale,
  });
  const desktopSavePort = persistentByDefault
    ? createBindingsSavePort(bindings)
    : null;
  const view = () => {
    const snapshot = controller.snapshot();
    return { questions: snapshot.questions, locale: snapshot.locale };
  };
  const runtimeServices = createWizardRuntimeServices(view, runtime);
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
  const browserStorage = persistentByDefault ? null : createBrowserStorage(
    controller,
    browserPhotoPortOf(runtimeServices.photo, persistentByDefault),
    tabCoordinator,
  );
  const savePort = persistentByDefault ? desktopSavePort : browserStorage;
  saveCoordinator = isPresent(savePort)
    ? createSaveCoordinator({
      controller,
      savePort,
      onSaved: () => onSaveState(false),
      onError: () => onSaveState(true),
    })
    : null;
  return {
    controller,
    saveCoordinator,
    persistentByDefault,
    browserStorage,
    tabCoordinator,
    startPort: persistentByDefault
      ? createBindingsStartPort(bindings)
      : createBrowserStartPort(),
    shutdownPort: persistentByDefault
      ? createBindingsShutdownPort(orElse(bindings?.closeApp, null))
      : null,
    photo: runtimeServices.photo,
    preview: runtimeServices.preview,
    exportServices: runtimeServices.exportServices,
  };
}

export function appSessionFactory(
  runtime: RuntimeComposition,
): AppSessionFactory {
  assertRuntimeCapabilities(runtime);
  return function createSession(locale, onSaveState) {
    return createAppSession(locale, onSaveState, runtime);
  };
}
