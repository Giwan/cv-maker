import {
  BROWSER_TAB_MESSAGE,
  BROWSER_TAB_STATUS,
  BROWSER_TAB_TAKEOVER_ATTEMPTS,
  BROWSER_TAB_TAKEOVER_DELAY_MS,
} from "../../constants/browser-tabs.ts";
import { freezeDeep } from "../../application/immutable.ts";
import { isPresent } from "../../guards.ts";
import type {
  BrowserTabCoordinator,
  BrowserTabCoordinatorOptions,
  BrowserTabListener,
  BrowserTabLockHandle,
  BrowserTabMessage,
  BrowserTabState,
  BrowserTabStatus,
} from "../../types/browser-tabs.ts";

function defaultSessionId(): string {
  return crypto.randomUUID();
}

function systemWait(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

function isTakeover(message: BrowserTabMessage): boolean {
  return message.type === BROWSER_TAB_MESSAGE.takeover;
}

function isReleased(message: BrowserTabMessage): boolean {
  return message.type === BROWSER_TAB_MESSAGE.released;
}

export function createBrowserTabCoordinator(
  options: BrowserTabCoordinatorOptions,
): BrowserTabCoordinator {
  const wait = options.wait ?? systemWait;
  const takeoverAttempts = options.takeoverAttempts ??
    BROWSER_TAB_TAKEOVER_ATTEMPTS;
  const takeoverDelayMs = options.takeoverDelayMs ??
    BROWSER_TAB_TAKEOVER_DELAY_MS;
  const sessionId = options.createSessionId?.() ?? defaultSessionId();
  const listeners = new Set<BrowserTabListener>();
  let status: BrowserTabStatus = options.lock.available
    ? BROWSER_TAB_STATUS.idle
    : BROWSER_TAB_STATUS.unsupported;
  let lockHandle: BrowserTabLockHandle | null = null;

  function snapshot(): BrowserTabState {
    return freezeDeep({ status, sessionId });
  }

  function publish(): void {
    const current = snapshot();
    [...listeners].forEach((listener) => listener(current));
  }

  function becomeWriter(handle: BrowserTabLockHandle): void {
    lockHandle = handle;
    status = BROWSER_TAB_STATUS.writer;
    publish();
  }

  async function claimActive(): Promise<BrowserTabStatus> {
    if (status === BROWSER_TAB_STATUS.writer) return status;
    if (!options.lock.available) {
      status = BROWSER_TAB_STATUS.unsupported;
      publish();
      return status;
    }
    const handle = await options.lock.acquire();
    if (isPresent(handle)) {
      becomeWriter(handle);
      return status;
    }
    status = BROWSER_TAB_STATUS.conflict;
    publish();
    return status;
  }

  async function detectConflict(): Promise<BrowserTabStatus> {
    if (
      status === BROWSER_TAB_STATUS.writer ||
      status === BROWSER_TAB_STATUS.handingOver ||
      status === BROWSER_TAB_STATUS.takenOver
    ) {
      return status;
    }
    if (!options.lock.available) {
      status = BROWSER_TAB_STATUS.unsupported;
      publish();
      return status;
    }
    if (await options.lock.queryHeld()) {
      status = BROWSER_TAB_STATUS.conflict;
      publish();
    }
    return status;
  }

  async function releaseLock(): Promise<void> {
    const handle = lockHandle;
    lockHandle = null;
    if (isPresent(handle)) await handle.release();
  }

  function postReleased(): void {
    options.channel.postMessage({
      type: BROWSER_TAB_MESSAGE.released,
      sessionId,
    });
  }

  async function releaseActive(): Promise<void> {
    if (status !== BROWSER_TAB_STATUS.writer) return;
    await releaseLock();
    status = BROWSER_TAB_STATUS.idle;
    postReleased();
    publish();
  }

  async function handOver(): Promise<void> {
    status = BROWSER_TAB_STATUS.handingOver;
    publish();
    try {
      await options.flushPendingWrites?.();
    } finally {
      await releaseLock();
      status = BROWSER_TAB_STATUS.takenOver;
      postReleased();
      publish();
    }
  }

  function receive(message: BrowserTabMessage): void {
    if (message.sessionId === sessionId) return;
    if (isTakeover(message) && status === BROWSER_TAB_STATUS.writer) {
      void handOver();
      return;
    }
    if (
      isReleased(message) &&
      (status === BROWSER_TAB_STATUS.conflict ||
        status === BROWSER_TAB_STATUS.browseOnly)
    ) {
      status = BROWSER_TAB_STATUS.idle;
      publish();
    }
  }

  async function takeOver(): Promise<boolean> {
    if (
      status !== BROWSER_TAB_STATUS.conflict &&
      status !== BROWSER_TAB_STATUS.browseOnly
    ) {
      return status === BROWSER_TAB_STATUS.writer;
    }
    options.channel.postMessage({
      type: BROWSER_TAB_MESSAGE.takeover,
      sessionId,
    });
    for (let attempt = 0; attempt < takeoverAttempts; attempt += 1) {
      const handle = await options.lock.acquire();
      if (isPresent(handle)) {
        becomeWriter(handle);
        return true;
      }
      await wait(takeoverDelayMs);
    }
    return false;
  }

  function browseOnly(): void {
    if (status !== BROWSER_TAB_STATUS.conflict) return;
    status = BROWSER_TAB_STATUS.browseOnly;
    publish();
  }

  options.channel.setListener(receive);

  return {
    snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    claimActive,
    detectConflict,
    takeOver,
    browseOnly,
    releaseActive,
    dispose: async () => {
      options.channel.setListener(null);
      await releaseActive();
      options.channel.close();
    },
  };
}
