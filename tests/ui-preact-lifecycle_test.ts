import { assert, assertEquals } from "./assert.ts";
import { createSaveCoordinator } from "../src/application/save-coordinator.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { QID } from "../src/constants/qids.ts";
import { defaultQuestions } from "../src/questions.ts";
import { registerLifecycleFlush } from "../src/ui-preact/lifecycle-flush.ts";
import { registerPageShowRefresh } from "../src/ui-preact/pageshow-refresh.ts";
import type {
  ConceptSavePort,
  TimeoutScheduler,
} from "../src/types/application.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type {
  LifecycleEventTarget,
  PageShowEventTarget,
  PageShowListener,
} from "../src/types/ui/lifecycle.ts";

interface FakeTimer {
  id: number;
  dueAt: number;
  callback: () => void;
}

function fakeScheduler() {
  let now = 0;
  let nextId = 1;
  const timers = new Map<number, FakeTimer>();
  const scheduler: TimeoutScheduler = {
    setTimeout: (callback, delayMs) => {
      const id = nextId;
      nextId += 1;
      timers.set(id, { id, dueAt: now + delayMs, callback });
      return id;
    },
    clearTimeout: (handle) => {
      timers.delete(handle as number);
    },
  };
  const advance = (ms: number) => {
    now += ms;
    for (;;) {
      const due = [...timers.values()]
        .filter((timer) => timer.dueAt <= now)
        .sort((left, right) => left.dueAt - right.dueAt)[0];
      if (!due) return;
      timers.delete(due.id);
      due.callback();
    }
  };
  return { scheduler, advance, pending: () => timers.size };
}

function fakeTarget() {
  const listeners = new Map<string, Array<() => void>>();
  const target: LifecycleEventTarget = {
    addEventListener: (type, listener) => {
      const list = listeners.get(type) ?? [];
      list.push(listener);
      listeners.set(type, list);
    },
    removeEventListener: (type, listener) => {
      listeners.set(
        type,
        (listeners.get(type) ?? []).filter((item) => item !== listener),
      );
    },
  };
  const fire = (type: string) => {
    (listeners.get(type) ?? []).forEach((listener) => listener());
  };
  return { target, fire, listeners };
}

function fakePageShowTarget() {
  const listeners = new Map<string, PageShowListener[]>();
  const target: PageShowEventTarget = {
    addEventListener: (type, listener) => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    removeEventListener: (type, listener) => {
      listeners.set(
        type,
        (listeners.get(type) ?? []).filter((item) => item !== listener),
      );
    },
  };
  const fire = (persisted: boolean) => {
    (listeners.get("pageshow") ?? []).forEach((listener) =>
      listener({ persisted })
    );
  };
  return { target, fire, listeners };
}

async function flushMicrotasks(rounds = 30): Promise<void> {
  for (let index = 0; index < rounds; index++) await null;
}

function fixture() {
  const controller = createSessionController({
    questions: defaultQuestions(),
    appVersion: "lifecycle-test",
  });
  controller.startNewConcept();
  const clock = fakeScheduler();
  const saved: ConceptFile[] = [];
  const port: ConceptSavePort = {
    save: (concept) => {
      saved.push(concept);
      return Promise.resolve();
    },
  };
  const coordinator = createSaveCoordinator({
    controller,
    savePort: port,
    scheduler: clock.scheduler,
  });
  return { controller, clock, saved, coordinator };
}

Deno.test("lifecycle: a pending debounced save is flushed immediately on beforeunload", async () => {
  const { controller, clock, saved, coordinator } = fixture();
  const { target, fire } = fakeTarget();
  registerLifecycleFlush(target, coordinator.saveNow);

  controller.setAnswer(QID.name, "Giwan");
  assertEquals(saved.length, 0);
  assert(clock.pending() === 1, "de debounce-timer staat nog open");

  fire("beforeunload");
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  assertEquals(saved[0].answers[QID.name], "Giwan");
  assert(clock.pending() === 0, "de debounce-timer is opgeruimd");
  coordinator.dispose();
});

Deno.test("lifecycle: without the unload flush the debounce only writes after its delay", async () => {
  const { controller, clock, saved, coordinator } = fixture();
  const { target } = fakeTarget();
  registerLifecycleFlush(target, coordinator.saveNow);

  controller.setAnswer(QID.name, "Giwan");
  clock.advance(399);
  await flushMicrotasks();
  assertEquals(saved.length, 0);
  clock.advance(1);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  coordinator.dispose();
});

Deno.test("lifecycle: unregistering removes the listener so a late unload writes nothing extra", async () => {
  const { controller, clock, saved, coordinator } = fixture();
  const { target, fire, listeners } = fakeTarget();
  const unregister = registerLifecycleFlush(target, coordinator.saveNow);
  assertEquals((listeners.get("beforeunload") ?? []).length, 1);
  unregister();
  assertEquals((listeners.get("beforeunload") ?? []).length, 0);

  controller.setAnswer(QID.name, "Giwan");
  fire("beforeunload");
  await flushMicrotasks();
  assertEquals(saved.length, 0);
  clock.advance(400);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  coordinator.dispose();
});

Deno.test("lifecycle: an unload flush with an empty draft writes nothing", async () => {
  const { saved, coordinator } = fixture();
  const { target, fire } = fakeTarget();
  registerLifecycleFlush(target, coordinator.saveNow);
  fire("beforeunload");
  await flushMicrotasks();
  assertEquals(saved.length, 0);
  coordinator.dispose();
});

Deno.test("lifecycle: only a persisted pageshow refreshes browser storage state", () => {
  const { target, fire } = fakePageShowTarget();
  let refreshes = 0;
  registerPageShowRefresh(target, () => {
    refreshes += 1;
  });

  fire(false);
  assertEquals(refreshes, 0);
  fire(true);
  assertEquals(refreshes, 1);
});
