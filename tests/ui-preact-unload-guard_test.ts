import { assertEquals } from "./assert.ts";
import { BEFORE_UNLOAD } from "../src/constants/lifecycle.ts";
import type { UnloadEvent, UnloadEventTarget } from "../src/types/ui/unload.ts";
import { registerUnloadGuard } from "../src/ui-preact/unload-guard.ts";

type Listener = (event: UnloadEvent) => void;

function fakeTarget() {
  const listeners = new Map<string, Listener[]>();
  const target: UnloadEventTarget = {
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
  const fire = (type: string, event: UnloadEvent) => {
    (listeners.get(type) ?? []).forEach((listener) => listener(event));
  };
  return { target, fire, listeners };
}

function fakeEvent() {
  const state = { prevented: false };
  const event: UnloadEvent = {
    preventDefault: () => {
      state.prevented = true;
    },
  };
  return { event, state };
}

Deno.test("unload guard: the guard prevents the unload only when answers would be lost", () => {
  const { target, fire } = fakeTarget();
  registerUnloadGuard(target, () => true);
  const { event, state } = fakeEvent();
  fire(BEFORE_UNLOAD, event);
  assertEquals(state.prevented, true);
  assertEquals(event.returnValue, "");
});

Deno.test("unload guard: without unsaved answers the event passes untouched", () => {
  const { target, fire } = fakeTarget();
  registerUnloadGuard(target, () => false);
  const { event, state } = fakeEvent();
  fire(BEFORE_UNLOAD, event);
  assertEquals(state.prevented, false);
  assertEquals(event.returnValue, undefined);
});

Deno.test("unload guard: the decision is evaluated when the event fires, not at registration", () => {
  const { target, fire } = fakeTarget();
  let warn = false;
  registerUnloadGuard(target, () => warn);
  const first = fakeEvent();
  fire(BEFORE_UNLOAD, first.event);
  assertEquals(first.state.prevented, false);
  warn = true;
  const second = fakeEvent();
  fire(BEFORE_UNLOAD, second.event);
  assertEquals(second.state.prevented, true);
});

Deno.test("unload guard: unregistering removes the beforeunload listener", () => {
  const { target, fire, listeners } = fakeTarget();
  const unregister = registerUnloadGuard(target, () => true);
  assertEquals((listeners.get(BEFORE_UNLOAD) ?? []).length, 1);
  unregister();
  assertEquals((listeners.get(BEFORE_UNLOAD) ?? []).length, 0);
  const { event, state } = fakeEvent();
  fire(BEFORE_UNLOAD, event);
  assertEquals(state.prevented, false);
});
