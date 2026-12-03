import {
  conceptFixture,
  createAppProbe,
  flushMicrotasks,
  installFakeClock,
  loadUiScript,
  must,
  startWizard,
  stepsFixture,
} from "./char-ui-fixtures.ts";
import { assert, assertEquals } from "./assert.ts";

const DEBOUNCE = 400;

function filledWizard(probe: Awaited<ReturnType<typeof createAppProbe>>) {
  probe.api.calls.length = 0;
  startWizard(
    probe,
    conceptFixture({ answers: { "basics.name": "Giwan" } }),
  );
}

const savesOf = (probe: Awaited<ReturnType<typeof createAppProbe>>) =>
  probe.api.calls.filter((call) => call.name === "saveConcept");

Deno.test("autosave: scheduleSave fires saveConcept once after 400ms of quiet", async () => {
  const clock = installFakeClock();
  try {
    const probe = await createAppProbe({ saveConcept: () => null });
    filledWizard(probe);
    const scheduleSave = probe.ctx.scheduleSave as () => void;
    scheduleSave();
    clock.advance(DEBOUNCE - 1);
    assertEquals(savesOf(probe).length, 0);
    clock.advance(1);
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 1);
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: repeated typing within the debounce window coalesces into one save", async () => {
  const clock = installFakeClock();
  try {
    const probe = await createAppProbe({ saveConcept: () => null });
    filledWizard(probe);
    const scheduleSave = probe.ctx.scheduleSave as () => void;
    scheduleSave();
    clock.advance(300);
    scheduleSave();
    clock.advance(300);
    scheduleSave();
    clock.advance(DEBOUNCE);
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 1);
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: current behaviour - a concept without answers is never saved", async () => {
  const clock = installFakeClock();
  try {
    const probe = await createAppProbe({ saveConcept: () => null });
    probe.api.calls.length = 0;
    startWizard(probe, conceptFixture());
    const scheduleSave = probe.ctx.scheduleSave as () => void;
    scheduleSave();
    clock.advance(DEBOUNCE * 2);
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 0);
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: saveNow cancels the pending debounce and writes immediately", async () => {
  const clock = installFakeClock();
  try {
    const probe = await createAppProbe({ saveConcept: () => null });
    filledWizard(probe);
    const scheduleSave = probe.ctx.scheduleSave as () => void;
    const saveNow = probe.ctx.saveNow as () => Promise<void>;
    scheduleSave();
    await saveNow();
    clock.advance(DEBOUNCE * 2);
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 1);
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: a save requested while another save is in flight is queued and runs once after", async () => {
  const clock = installFakeClock();
  try {
    let release: (value: unknown) => void = () => {};
    let first = true;
    const probe = await createAppProbe({
      saveConcept: () => {
        if (!first) return Promise.resolve(null);
        first = false;
        return new Promise((resolve) => {
          release = resolve;
        });
      },
    });
    filledWizard(probe);
    const save = probe.ctx.save as () => Promise<void>;
    const scheduleSave = probe.ctx.scheduleSave as () => void;
    const state = probe.ctx.state as { saving: boolean; pendingSave: boolean };
    void save();
    await flushMicrotasks();
    assertEquals(state.saving, true);
    scheduleSave();
    clock.advance(DEBOUNCE);
    await flushMicrotasks();
    assertEquals(state.pendingSave, true);
    assertEquals(savesOf(probe).length, 1);
    release(null);
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 2);
    assertEquals(state.pendingSave, false);
    assertEquals(state.saving, false);
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: current behaviour - several saves requested during one flight collapse into a single follow-up save", async () => {
  const clock = installFakeClock();
  try {
    let release: (value: unknown) => void = () => {};
    const probe = await createAppProbe({
      saveConcept: () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    });
    filledWizard(probe);
    const save = probe.ctx.save as () => Promise<void>;
    void save();
    await flushMicrotasks();
    void save();
    void save();
    void save();
    release(null);
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 2);
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: a failed save shows an error toast but resets the saving flag", async () => {
  const clock = installFakeClock();
  try {
    const probe = await createAppProbe({
      saveConcept: () => {
        throw new Error("schijf vol");
      },
    });
    filledWizard(probe);
    const save = probe.ctx.save as () => Promise<void>;
    await save();
    const state = probe.ctx.state as { saving: boolean };
    assertEquals(state.saving, false);
    const toast = must(probe.doc.getElementById("toast"), "toast");
    assertEquals(toast.textContent, "Opslaan mislukt: schijf vol");
    assertEquals(toast.getAttribute("role"), "alert");
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: every save stamps meta.updatedAt and ui.lastStepId of the current step", async () => {
  const clock = installFakeClock();
  try {
    const probe = await createAppProbe({ saveConcept: () => null });
    filledWizard(probe);
    const save = probe.ctx.save as () => Promise<void>;
    const before = new Date().toISOString();
    await save();
    const payload = savesOf(probe)[0].payload as {
      ui: { lastStepId: string };
      meta: { updatedAt: string };
    };
    assertEquals(payload.ui.lastStepId, "stap-1");
    assert(payload.meta.updatedAt >= before);
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: beforeunload bypasses the debounce and writes the concept fire-and-forget", async () => {
  const clock = installFakeClock();
  try {
    const listeners: Record<string, () => void> = {};
    const probe = await createAppProbe({
      saveConcept: () => null,
      loadState: () => ({
        questions: stepsFixture(),
        concept: conceptFixture({
          answers: { "basics.name": "Giwan" },
        }),
        appVersion: "test",
        exportDirectory: "/tmp",
      }),
    });
    probe.globals.addEventListener = (name: string, cb: () => void) => {
      listeners[name] = cb;
    };
    await loadUiScript(probe.globals, probe.doc, "app/boot.js");
    await flushMicrotasks();
    probe.api.calls.length = 0;
    const scheduleSave = probe.ctx.scheduleSave as () => void;
    scheduleSave();
    listeners.beforeunload();
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 1);
    clock.advance(DEBOUNCE * 2);
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 1);
  } finally {
    clock.restore();
  }
});

Deno.test("autosave: current behaviour - beforeunload without answers writes nothing", async () => {
  const clock = installFakeClock();
  try {
    const listeners: Record<string, () => void> = {};
    const probe = await createAppProbe({
      saveConcept: () => null,
      loadState: () => ({
        questions: stepsFixture(),
        concept: null,
        appVersion: "test",
        exportDirectory: "/tmp",
      }),
    });
    probe.globals.addEventListener = (name: string, cb: () => void) => {
      listeners[name] = cb;
    };
    await loadUiScript(probe.globals, probe.doc, "app/boot.js");
    await flushMicrotasks();
    probe.api.calls.length = 0;
    listeners.beforeunload();
    await flushMicrotasks();
    assertEquals(savesOf(probe).length, 0);
  } finally {
    clock.restore();
  }
});
