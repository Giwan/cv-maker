import { useEffect, useRef, useState } from "preact/hooks";
import {
  isConflictBrowserTabStatus,
  isUnsupportedBrowserTabStatus,
  isWritableBrowserTabStatus,
} from "../application/browser-tab-predicates.ts";
import { isPresent } from "../guards.ts";
import type { BrowserTabState } from "../types/browser-tabs.ts";
import type {
  BrowserTabActivation,
  BrowserTabOwnership,
  BrowserTabOwnershipOptions,
} from "../types/ui/tabs.ts";

function coordinationSupported(
  options: BrowserTabOwnershipOptions,
): boolean {
  if (options.persistentByDefault) return true;
  return isPresent(options.tabCoordinator) &&
    !isUnsupportedBrowserTabStatus(options.tabCoordinator.snapshot().status);
}

export function useBrowserTabOwnership(
  options: BrowserTabOwnershipOptions,
): BrowserTabOwnership {
  const [state, setState] = useState<BrowserTabState | null>(null);
  const pendingActivation = useRef<BrowserTabActivation | null>(null);
  const tabCoordinator = options.tabCoordinator;

  useEffect(() => {
    if (!isPresent(tabCoordinator)) return;
    const update = (next: BrowserTabState) => setState(next);
    update(tabCoordinator.snapshot());
    return tabCoordinator.subscribe(update);
  }, [tabCoordinator]);

  const claimActivation = async (
    activation: BrowserTabActivation,
  ): Promise<boolean> => {
    if (options.persistentByDefault) return true;
    if (!coordinationSupported(options) || !isPresent(tabCoordinator)) {
      options.onUnsupported();
      return false;
    }
    const status = await tabCoordinator.claimActive();
    if (isWritableBrowserTabStatus(status)) return true;
    if (isConflictBrowserTabStatus(status)) {
      pendingActivation.current = activation;
      return false;
    }
    if (isUnsupportedBrowserTabStatus(status)) options.onUnsupported();
    return false;
  };

  const takeOver = async (): Promise<boolean> => {
    if (!isPresent(tabCoordinator)) return false;
    const taken = await tabCoordinator.takeOver();
    if (!taken) return false;
    const activation = pendingActivation.current;
    pendingActivation.current = null;
    if (isPresent(activation)) {
      await activation();
    } else {
      await tabCoordinator.releaseActive();
    }
    return true;
  };

  const browseOnly = () => {
    pendingActivation.current = null;
    tabCoordinator?.browseOnly();
  };

  const detectConflict = async () => {
    return await tabCoordinator?.detectConflict() ?? null;
  };

  return { state, claimActivation, takeOver, browseOnly, detectConflict };
}
