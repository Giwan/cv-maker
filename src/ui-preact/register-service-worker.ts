import {
  PWA_INSTALLED_STATE,
  PWA_SERVICE_WORKER_FILE,
  PWA_SKIP_WAITING_MESSAGE,
} from "../constants/pwa.ts";
import { isPresent } from "../guards.ts";
import type {
  PwaNavigator,
  PwaRegistration,
  PwaServiceWorkerContainer,
  PwaUpdateController,
  PwaUpdateOptions,
} from "../types/pwa.ts";

function serviceWorkerContainer(): PwaServiceWorkerContainer | null {
  const navigatorWithPwa =
    (globalThis as { navigator?: PwaNavigator }).navigator;
  return navigatorWithPwa?.serviceWorker ?? null;
}

function availableWorker(
  registration: PwaRegistration,
  container: PwaServiceWorkerContainer,
) {
  return isPresent(container.controller) ? registration.waiting : null;
}

export function registerServiceWorkerUpdate(
  options: PwaUpdateOptions,
): PwaUpdateController | null {
  const container = serviceWorkerContainer();
  if (!isPresent(container)) return null;
  const serviceWorker = container;
  let waiting: PwaRegistration["waiting"] = null;

  function offer(registration: PwaRegistration): void {
    waiting = availableWorker(registration, serviceWorker);
    if (isPresent(waiting)) options.onAvailable();
  }

  function watchInstalling(registration: PwaRegistration): void {
    const worker = registration.installing;
    worker?.addEventListener?.("statechange", () => {
      if (
        Object.is(worker.state, PWA_INSTALLED_STATE) &&
        isPresent(serviceWorker.controller)
      ) {
        waiting = registration.waiting;
        if (isPresent(waiting)) options.onAvailable();
      }
    });
  }

  serviceWorker.addEventListener("controllerchange", options.onControlled);
  void serviceWorker.register(PWA_SERVICE_WORKER_FILE).then((registration) => {
    offer(registration);
    registration.addEventListener("updatefound", () => {
      watchInstalling(registration);
    });
  }).catch(() => null);

  return {
    applyUpdate: () => {
      waiting?.postMessage({ type: PWA_SKIP_WAITING_MESSAGE });
    },
  };
}
