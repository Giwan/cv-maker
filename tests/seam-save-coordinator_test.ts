import { assertEquals } from "./assert.ts";
import { createSaveCoordinator } from "../src/application/save-coordinator.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { QID } from "../src/constants/qids.ts";
import { defaultQuestions } from "../src/questions.ts";
import type {
  ConceptSavePort,
  SessionController,
  TimeoutScheduler,
} from "../src/types/application.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { Clock } from "../src/types/clock.ts";

const DEBOUNCE = 400;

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
  return { scheduler, advance };
}

async function flushMicrotasks(rounds = 30): Promise<void> {
  for (let index = 0; index < rounds; index++) await null;
}

function controllerFixture(clock?: Clock): SessionController {
  const controller = createSessionController({
    questions: defaultQuestions(),
    appVersion: "save-test",
    clock,
  });
  controller.startNewConcept();
  return controller;
}

function coordinatorFixture(savePort?: ConceptSavePort, draftClock?: Clock) {
  const controller = controllerFixture(draftClock);
  const clock = fakeScheduler();
  const saved: ConceptFile[] = [];
  const successes: boolean[] = [];
  const errors: unknown[] = [];
  const port = savePort ?? {
    save: (concept: ConceptFile) => {
      saved.push(concept);
      return Promise.resolve();
    },
  };
  const coordinator = createSaveCoordinator({
    controller,
    savePort: port,
    scheduler: clock.scheduler,
    onSaved: () => successes.push(true),
    onError: (error) => errors.push(error),
  });
  return { controller, clock, coordinator, saved, successes, errors };
}

Deno.test("save coordinator: a controller revision fires one save after 400ms of quiet", async () => {
  const { controller, clock, saved, successes } = coordinatorFixture();
  controller.setAnswer(QID.name, "Giwan");
  clock.advance(DEBOUNCE - 1);
  assertEquals(saved.length, 0);
  clock.advance(1);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  assertEquals(saved[0].answers[QID.name], "Giwan");
  assertEquals(successes.length, 1);
});

Deno.test("save coordinator: repeated revisions inside the debounce window coalesce into one save", async () => {
  const { controller, clock, saved } = coordinatorFixture();
  controller.setAnswer(QID.name, "G");
  clock.advance(300);
  controller.setAnswer(QID.name, "Gi");
  clock.advance(300);
  controller.setAnswer(QID.name, "Giwan");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  assertEquals(saved[0].answers[QID.name], "Giwan");
});

Deno.test("save coordinator: a concept without answers is never saved", async () => {
  const { controller, clock, saved } = coordinatorFixture();
  controller.goToStep(1);
  clock.advance(DEBOUNCE * 2);
  await flushMicrotasks();
  assertEquals(saved.length, 0);
});

Deno.test("save coordinator: clearing the last answer before the debounce settles cancels the save", async () => {
  const { controller, clock, saved } = coordinatorFixture();
  controller.setAnswer(QID.name, "Giwan");
  clock.advance(300);
  controller.removeAnswer(QID.name);
  clock.advance(DEBOUNCE * 2);
  await flushMicrotasks();
  assertEquals(saved.length, 0);
});

Deno.test("save coordinator: clearing the last answer after a successful save persists the empty answers", async () => {
  const { controller, coordinator, saved } = coordinatorFixture();
  controller.setAnswer(QID.name, "Giwan");
  await coordinator.saveNow();

  controller.removeAnswer(QID.name);
  await coordinator.saveNow();

  assertEquals(saved.length, 2);
  assertEquals(saved[1].answers, {});
  coordinator.dispose();
});

Deno.test("save coordinator: a fresh empty draft does not inherit the previous draft's save history", async () => {
  let moment = new Date("2026-01-01T00:00:00.000Z");
  const draftClock: Clock = { now: () => new Date(moment) };
  const { controller, coordinator, saved } = coordinatorFixture(
    undefined,
    draftClock,
  );
  controller.setAnswer(QID.name, "Giwan");
  await coordinator.saveNow();
  moment = new Date("2026-01-01T00:00:01.000Z");

  controller.startNewConcept();
  await coordinator.saveNow();

  assertEquals(saved.length, 1);
  coordinator.dispose();
});

Deno.test("save coordinator: saveNow cancels the pending debounce and writes immediately", async () => {
  const { controller, clock, coordinator, saved } = coordinatorFixture();
  controller.setAnswer(QID.name, "Giwan");
  await coordinator.saveNow();
  clock.advance(DEBOUNCE * 2);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
});

Deno.test("save coordinator: a revision settled during one save queues exactly one follow-up save", async () => {
  let release: (value: void) => void = () => {};
  let first = true;
  const saved: ConceptFile[] = [];
  const port: ConceptSavePort = {
    save: (concept) => {
      saved.push(concept);
      if (!first) return Promise.resolve();
      first = false;
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    },
  };
  const { controller, clock } = coordinatorFixture(port);
  controller.setAnswer(QID.name, "G");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  controller.setAnswer(QID.name, "Gi");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  release();
  await flushMicrotasks();
  assertEquals(saved.length, 2);
  assertEquals(saved[1].answers[QID.name], "Gi");
});

Deno.test("save coordinator: several revisions during one flight collapse into a single follow-up save", async () => {
  let release: (value: void) => void = () => {};
  let first = true;
  const saved: ConceptFile[] = [];
  const port: ConceptSavePort = {
    save: (concept) => {
      saved.push(concept);
      if (!first) return Promise.resolve();
      first = false;
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    },
  };
  const { controller, clock } = coordinatorFixture(port);
  controller.setAnswer(QID.name, "G");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  controller.setAnswer(QID.name, "Gi");
  clock.advance(100);
  controller.setAnswer(QID.name, "Giw");
  clock.advance(100);
  controller.setAnswer(QID.name, "Giwan");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  release();
  await flushMicrotasks();
  assertEquals(saved.length, 2);
  assertEquals(saved[1].answers[QID.name], "Giwan");
});

Deno.test("save coordinator: saveNow waits for an in-flight write before returning", async () => {
  let release: (value: void) => void = () => {};
  let first = true;
  const saved: ConceptFile[] = [];
  const port: ConceptSavePort = {
    save: (concept) => {
      saved.push(concept);
      if (!first) return Promise.resolve();
      first = false;
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    },
  };
  const { controller, clock, coordinator } = coordinatorFixture(port);
  controller.setAnswer(QID.name, "G");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  controller.setAnswer(QID.name, "Giwan");

  let returned = false;
  const flush = coordinator.saveNow().then(() => {
    returned = true;
  });
  await flushMicrotasks(3);
  assertEquals(returned, false);
  release();
  await flush;
  assertEquals(returned, true);
  assertEquals(saved.at(-1)?.answers[QID.name], "Giwan");
});

Deno.test("save coordinator: a failed save reports through the injected error port and later saves still run", async () => {
  let fail = true;
  const saved: ConceptFile[] = [];
  const port: ConceptSavePort = {
    save: (concept) => {
      if (fail) return Promise.reject(new Error("schijf vol"));
      saved.push(concept);
      return Promise.resolve();
    },
  };
  const { controller, clock, successes, errors } = coordinatorFixture(port);
  controller.setAnswer(QID.name, "Giwan");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  assertEquals(errors.length, 1);
  assertEquals(successes.length, 0);
  fail = false;
  controller.setAnswer(QID.name, "Giwan Persaud");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  assertEquals(successes.length, 1);
});

Deno.test("save coordinator defect fix: the navigation save carries the step navigated to", async () => {
  const { controller, clock, saved } = coordinatorFixture();
  controller.setAnswer(QID.name, "Giwan");
  controller.goToStep(1);
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  assertEquals(saved[0].ui.lastStepId, "profiel");
});

Deno.test("save coordinator: dispose cancels the subscription and the pending timer", async () => {
  const { controller, clock, coordinator, saved } = coordinatorFixture();
  controller.setAnswer(QID.name, "Giwan");
  coordinator.dispose();
  clock.advance(DEBOUNCE * 2);
  await flushMicrotasks();
  controller.setAnswer(QID.name, "Opnieuw");
  clock.advance(DEBOUNCE * 2);
  await flushMicrotasks();
  assertEquals(saved.length, 0);
});

Deno.test("save coordinator: cancelPending drops the debounce without ending later saves", async () => {
  const { controller, clock, coordinator, saved } = coordinatorFixture();
  controller.setAnswer(QID.name, "Giwan");
  coordinator.cancelPending();
  clock.advance(DEBOUNCE * 2);
  await flushMicrotasks();
  assertEquals(saved.length, 0);

  controller.setAnswer(QID.name, "Opnieuw");
  clock.advance(DEBOUNCE);
  await flushMicrotasks();
  assertEquals(saved.length, 1);
  assertEquals(saved[0].answers[QID.name], "Opnieuw");
  coordinator.dispose();
});

Deno.test("save coordinator: a repeated flush without a new revision does not write twice", async () => {
  const { controller, coordinator, saved } = coordinatorFixture();
  controller.setAnswer(QID.name, "Giwan");
  await coordinator.saveNow();
  await coordinator.saveNow();
  assertEquals(saved.length, 1);
  coordinator.dispose();
});
