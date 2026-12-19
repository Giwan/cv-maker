import { BROWSER_TAB_LOCK_NAME } from "../../constants/browser-tabs.ts";
import { isPresent, orEmpty } from "../../guards.ts";
import type {
  BrowserLockManager,
  BrowserTabLockHandle,
  BrowserTabLockPort,
  BrowserTabNavigator,
} from "../../types/browser-tabs.ts";

function lockManager(): BrowserLockManager | null {
  const navigatorWithLocks =
    (globalThis as { navigator?: BrowserTabNavigator }).navigator;
  const locks = navigatorWithLocks?.locks;
  return typeof locks?.request === "function" ? locks : null;
}

function acquireExclusive(
  manager: BrowserLockManager,
): Promise<BrowserTabLockHandle | null> {
  return new Promise((resolve) => {
    let settled = false;
    let releaseHold: () => void = () => {};
    const holdLock = new Promise<void>((resolveHold) => {
      releaseHold = resolveHold;
    });
    const finish = (handle: BrowserTabLockHandle | null) => {
      if (settled) return;
      settled = true;
      resolve(handle);
    };

    const request = manager.request(
      BROWSER_TAB_LOCK_NAME,
      { ifAvailable: true },
      async (lock) => {
        if (!isPresent(lock)) {
          finish(null);
          return;
        }
        finish({
          release: async () => {
            releaseHold();
            await released;
          },
        });
        await holdLock;
      },
    );
    const released = request.then(
      () => undefined,
      () => undefined,
    );
    void request.catch(() => finish(null));
  });
}

async function heldByAnotherClient(
  manager: BrowserLockManager,
): Promise<boolean> {
  if (!isPresent(manager.query)) return false;
  const state = await manager.query();
  return orEmpty(state.held).some((lock) =>
    Object.is(lock.name, BROWSER_TAB_LOCK_NAME)
  );
}

export function createBrowserTabLock(): BrowserTabLockPort {
  const manager = lockManager();
  return {
    available: isPresent(manager),
    acquire: () =>
      isPresent(manager) ? acquireExclusive(manager) : Promise.resolve(null),
    queryHeld: () =>
      isPresent(manager) ? heldByAnotherClient(manager) : Promise.resolve(true),
  };
}
