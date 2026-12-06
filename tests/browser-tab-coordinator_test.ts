import { assert, assertEquals } from "./assert.ts";
import {
  BROWSER_TAB_MESSAGE,
  BROWSER_TAB_STATUS,
} from "../src/constants/browser-tabs.ts";
import { createBrowserTabCoordinator } from "../src/runtime/browser/browser-tab-coordinator.ts";
import type {
  BrowserTabChannelPort,
  BrowserTabCoordinatorOptions,
  BrowserTabLockHandle,
  BrowserTabLockPort,
  BrowserTabMessage,
  BrowserTabMessageListener,
} from "../src/types/browser-tabs.ts";

function immediateWait(): Promise<void> {
  return Promise.resolve();
}

function sharedLock() {
  let held = false;
  const events: string[] = [];
  const lock: BrowserTabLockPort = {
    available: true,
    queryHeld: () => Promise.resolve(held),
    acquire: () => {
      if (held) {
        events.push("acquire:busy");
        return Promise.resolve(null);
      }
      held = true;
      events.push("acquire:free");
      const handle: BrowserTabLockHandle = {
        release: () => {
          held = false;
          events.push("release");
          return Promise.resolve();
        },
      };
      return Promise.resolve(handle);
    },
  };
  return { lock, events };
}

function channelHub() {
  const listeners = new Set<BrowserTabMessageListener>();
  const messages: BrowserTabMessage[] = [];
  function port(): BrowserTabChannelPort {
    let listener: BrowserTabMessageListener | null = null;
    const registration = (message: BrowserTabMessage) => {
      listener?.(message);
    };
    listeners.add(registration);
    return {
      postMessage: (message) => {
        messages.push(message);
        queueMicrotask(() => {
          listeners.forEach((current) => current(message));
        });
      },
      setListener: (next) => {
        listener = next;
      },
      close: () => listeners.delete(registration),
    };
  }
  return { port, messages };
}

function coordinatorOptions(
  lock: BrowserTabLockPort,
  channel: BrowserTabChannelPort,
  sessionId: string,
  flushPendingWrites?: () => Promise<void>,
): BrowserTabCoordinatorOptions {
  return {
    lock,
    channel,
    flushPendingWrites,
    wait: immediateWait,
    createSessionId: () => sessionId,
    takeoverAttempts: 8,
    takeoverDelayMs: 0,
  };
}

function microtasks(count = 8): Promise<void> {
  let chain = Promise.resolve();
  for (let index = 0; index < count; index += 1) {
    chain = chain.then(() => undefined);
  }
  return chain;
}

Deno.test("browser tab coordinator: the first active tab writes and the second sees a conflict", async () => {
  const shared = sharedLock();
  const hub = channelHub();
  const first = createBrowserTabCoordinator(
    coordinatorOptions(shared.lock, hub.port(), "tab-one"),
  );
  const second = createBrowserTabCoordinator(
    coordinatorOptions(shared.lock, hub.port(), "tab-two"),
  );

  assertEquals(await first.claimActive(), BROWSER_TAB_STATUS.writer);
  assertEquals(await second.claimActive(), BROWSER_TAB_STATUS.conflict);
  assertEquals(second.snapshot().status, BROWSER_TAB_STATUS.conflict);
});

Deno.test("browser tab coordinator: takeover flushes pending work before releasing the old writer", async () => {
  const shared = sharedLock();
  const hub = channelHub();
  const events: string[] = [];
  const first = createBrowserTabCoordinator(
    coordinatorOptions(shared.lock, hub.port(), "tab-one", () => {
      events.push("flush");
      return Promise.resolve();
    }),
  );
  const second = createBrowserTabCoordinator(
    coordinatorOptions(shared.lock, hub.port(), "tab-two"),
  );
  await first.claimActive();
  await second.claimActive();

  const taken = await second.takeOver();
  await microtasks();

  assertEquals(taken, true);
  assertEquals(events, ["flush"]);
  assertEquals(first.snapshot().status, BROWSER_TAB_STATUS.takenOver);
  assertEquals(second.snapshot().status, BROWSER_TAB_STATUS.writer);
  assertEquals(
    hub.messages.some((message) =>
      message.type === BROWSER_TAB_MESSAGE.takeover
    ),
    true,
  );
});

Deno.test("browser tab coordinator: release wakes a browse-only tab without personal data in messages", async () => {
  const shared = sharedLock();
  const hub = channelHub();
  const first = createBrowserTabCoordinator(
    coordinatorOptions(shared.lock, hub.port(), "tab-one"),
  );
  const second = createBrowserTabCoordinator(
    coordinatorOptions(shared.lock, hub.port(), "tab-two"),
  );
  await first.claimActive();
  await second.claimActive();
  second.browseOnly();

  await first.releaseActive();
  await microtasks();

  assertEquals(second.snapshot().status, BROWSER_TAB_STATUS.idle);
  assert(
    hub.messages.every((message) =>
      Object.keys(message).sort().join(",") === "sessionId,type"
    ),
  );
});

Deno.test("browser tab coordinator: unsupported lock primitives are explicit", async () => {
  const hub = channelHub();
  const coordinator = createBrowserTabCoordinator(
    coordinatorOptions(
      {
        available: false,
        acquire: () => Promise.resolve(null),
        queryHeld: () => Promise.resolve(true),
      },
      hub.port(),
      "tab-one",
    ),
  );

  assertEquals(await coordinator.claimActive(), BROWSER_TAB_STATUS.unsupported);
});

Deno.test("browser tab coordinator: boot detection exposes an existing writer without claiming it", async () => {
  const shared = sharedLock();
  const hub = channelHub();
  const first = createBrowserTabCoordinator(
    coordinatorOptions(shared.lock, hub.port(), "tab-one"),
  );
  const second = createBrowserTabCoordinator(
    coordinatorOptions(shared.lock, hub.port(), "tab-two"),
  );

  await first.claimActive();
  assertEquals(await second.detectConflict(), BROWSER_TAB_STATUS.conflict);
  assertEquals(second.snapshot().status, BROWSER_TAB_STATUS.conflict);
});
