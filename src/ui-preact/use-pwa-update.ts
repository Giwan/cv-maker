import { useEffect, useRef, useState } from "preact/hooks";
import { flushBeforePwaUpdate } from "../application/pwa-update-preparation.ts";
import { isPresent } from "../guards.ts";
import type {
  PwaReloadLocation,
  PwaUpdateController,
  PwaUpdateLifecycle,
  PwaUpdateLifecycleOptions,
} from "../types/pwa.ts";
import { registerServiceWorkerUpdate } from "./register-service-worker.ts";
import { useMounted } from "./use-mounted.ts";

function canPreparePwaUpdate(
  controller: PwaUpdateController | null,
  preparing: boolean,
): controller is PwaUpdateController {
  return isPresent(controller) && !preparing;
}

function reloadPage(): void {
  (globalThis as { location?: PwaReloadLocation }).location?.reload();
}

function noticeControllerFor(
  controller: PwaUpdateController | null,
  applyUpdate: () => void,
): PwaUpdateController | null {
  return isPresent(controller) ? { applyUpdate } : null;
}

export function usePwaUpdate(
  options: PwaUpdateLifecycleOptions,
): PwaUpdateLifecycle {
  const [available, setAvailable] = useState(false);
  const [updateController, setUpdateController] = useState<
    PwaUpdateController | null
  >(null);
  const [preparing, setPreparing] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const reloading = useRef(false);
  const preparingRef = useRef(false);
  const mounted = useMounted();

  useEffect(() => {
    let active = true;
    const controller = registerServiceWorkerUpdate({
      onAvailable: () => {
        if (active) setAvailable(true);
      },
      onControlled: () => {
        if (!active) return;
        reloading.current = true;
        reloadPage();
      },
    });
    setUpdateController(controller);
    return () => {
      active = false;
    };
  }, []);

  function applyUpdate(): void {
    const controller = updateController;
    if (!canPreparePwaUpdate(controller, preparingRef.current)) return;
    preparingRef.current = true;
    setPreparing(true);
    void flushBeforePwaUpdate(options.saveNow, options.settleStorage).then(
      () => {
        if (!mounted.current) return;
        controller.applyUpdate();
        preparingRef.current = false;
        setPreparing(false);
      },
    );
  }

  function dismiss(): void {
    setDismissed(true);
  }

  function isReloading(): boolean {
    return reloading.current;
  }

  return {
    available,
    dismissed,
    controller: noticeControllerFor(updateController, applyUpdate),
    busy: preparing,
    isReloading,
    dismiss,
  };
}
