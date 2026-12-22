import { useEffect } from "preact/hooks";
import { isRememberedStorageMode } from "../application/browser-storage-predicates.ts";
import { hasContent, isPresent } from "../guards.ts";
import type { SessionController } from "../types/application.ts";
import type { BrowserStorageCoordinator } from "../types/browser-storage.ts";
import type { WizardLifecycleOptions } from "../types/ui/wizard-lifecycle.ts";
import { registerLifecycleFlush } from "./lifecycle-flush.ts";
import { registerPageShowRefresh } from "./pageshow-refresh.ts";
import { useCurrent } from "./use-current.ts";
import { registerUnloadGuard } from "./unload-guard.ts";

function conceptHasAnswers(controller: SessionController): boolean {
  return hasContent(controller.snapshot().concept?.answers);
}

function hasUnrememberedAnswers(
  controller: SessionController,
  browserStorage: BrowserStorageCoordinator | null,
): boolean {
  return conceptHasAnswers(controller) &&
    !isRememberedStorageMode(browserStorage?.snapshot().storageMode);
}

function shouldWarnBeforeUnload(
  controller: SessionController,
  browserStorage: BrowserStorageCoordinator | null,
  updateReloading: () => boolean,
): boolean {
  if (updateReloading()) return false;
  return hasUnrememberedAnswers(controller, browserStorage);
}

export function useSessionLifecycle(
  options: WizardLifecycleOptions,
): void {
  const { session } = options;
  const reloadingRef = useCurrent(options.isPwaReloading);

  function isUpdateReloading(): boolean {
    return reloadingRef.current();
  }

  async function refreshStoredDrafts(): Promise<void> {
    await session.browserStorage?.refreshDrafts();
  }

  function shouldWarn(): boolean {
    return shouldWarnBeforeUnload(
      session.controller,
      session.browserStorage,
      isUpdateReloading,
    );
  }

  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const saveNow = session.saveCoordinator?.saveNow;
    if (isPresent(saveNow)) {
      cleanups.push(registerLifecycleFlush(globalThis, saveNow));
    }
    cleanups.push(registerPageShowRefresh(globalThis, refreshStoredDrafts));
    if (!session.persistentByDefault) {
      cleanups.push(registerUnloadGuard(globalThis, shouldWarn));
    }
    return () => {
      cleanups.forEach((cleanup) => cleanup());
      void session.tabCoordinator?.dispose();
    };
  }, [session]);
}
