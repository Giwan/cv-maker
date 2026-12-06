import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import {
  fixtureConceptWithoutPhoto,
  pdfWithConcept,
} from "./char-pdf-fixtures.ts";
import {
  clickIn,
  createPreactDocument,
  firstField,
  flushEffects,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { START_COPY } from "../src/constants/start.ts";
import { WIZARD_COPY } from "../src/constants/wizard.ts";
import { WizardApp } from "../src/ui-preact/wizard-app.tsx";

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  ) as Element | undefined;
  return must(found ?? null, `knop '${text}'`);
}

function renderApp() {
  const doc = createPreactDocument();
  return renderInto(doc, h(WizardApp as never, {}) as never);
}

function onStartScreen(root: Element): boolean {
  return root.querySelector(".step-rail") === null;
}

async function withoutBindings(run: () => Promise<void>): Promise<void> {
  const target = globalThis as Record<string, unknown>;
  const original = target.bindings;
  delete target.bindings;
  try {
    await run();
  } finally {
    if (original === undefined) {
      delete target.bindings;
    } else {
      target.bindings = original;
    }
  }
}

async function withDesktopBindings(run: () => Promise<void>): Promise<void> {
  const target = globalThis as Record<string, unknown>;
  const original = target.bindings;
  target.bindings = {
    saveConcept: () => Promise.resolve({ ok: true }),
    loadState: () => Promise.resolve({ concept: null }),
    clearConcept: () => Promise.resolve({ ok: true }),
  };
  try {
    await run();
  } finally {
    if (original === undefined) {
      delete target.bindings;
    } else {
      target.bindings = original;
    }
  }
}

type UnloadListener = (event: {
  preventDefault(): void;
  returnValue?: unknown;
}) => void;

function captureUnloadListeners() {
  const target = globalThis as Record<string, unknown>;
  const originalAdd = target.addEventListener;
  const originalRemove = target.removeEventListener;
  const listeners: UnloadListener[] = [];
  target.addEventListener = (type: string, listener: UnloadListener) => {
    if (type === "beforeunload") listeners.push(listener);
  };
  target.removeEventListener = () => {};
  const restore = () => {
    target.addEventListener = originalAdd;
    target.removeEventListener = originalRemove;
  };
  const fire = () => {
    const state = { prevented: false };
    const event = {
      preventDefault: () => {
        state.prevented = true;
      },
      returnValue: undefined as unknown,
    };
    listeners.forEach((listener) => listener(event));
    return { prevented: state.prevented, returnValue: event.returnValue };
  };
  return { listeners, fire, restore };
}

async function enterWizard(root: Element): Promise<void> {
  await clickIn(buttonWithText(root, START_COPY.newLabel));
  assertEquals(onStartScreen(root), false);
}

Deno.test("wizard app browser: the exit to start asks confirmation once answers exist and loses them honestly", async () => {
  await withoutBindings(async () => {
    const root = renderApp();
    await flushEffects();
    assertEquals(onStartScreen(root), true);
    await enterWizard(root);
    await clickIn(buttonWithText(root, WIZARD_COPY.backToStartLabel));
    assertEquals(root.querySelector('[role="dialog"]'), null);
    assertEquals(onStartScreen(root), true);

    await enterWizard(root);
    await typeIn(must(firstField(root), "naamveld"), "Giwan");
    await clickIn(buttonWithText(root, WIZARD_COPY.backToStartLabel));
    const dialog = must(root.querySelector('[role="dialog"]'), "dialoog");
    assert(dialog.textContent.includes(WIZARD_COPY.backToStartConfirmMessage));
    await clickIn(buttonWithText(root, WIZARD_COPY.backToStartDiscardLabel));
    assertEquals(onStartScreen(root), true);
  });
});

Deno.test("wizard app desktop: the exit to start never asks confirmation because answers are autosaved", async () => {
  await withDesktopBindings(async () => {
    const root = renderApp();
    await flushEffects();
    assertEquals(onStartScreen(root), true);
    await enterWizard(root);
    await typeIn(must(firstField(root), "naamveld"), "Giwan");
    const next = must(
      [...root.querySelectorAll(".wizard-nav button")][1] ?? null,
      "volgende-knop",
    );
    await clickIn(next);
    await clickIn(buttonWithText(root, WIZARD_COPY.backToStartLabel));
    assertEquals(root.querySelector('[role="dialog"]'), null);
    assertEquals(onStartScreen(root), true);
  });
});

Deno.test("wizard app desktop: the autosaved draft can be resumed after the exit to start", async () => {
  await withDesktopBindings(async () => {
    const root = renderApp();
    await flushEffects();
    await enterWizard(root);
    await typeIn(must(firstField(root), "naamveld"), "Giwan");
    const next = must(
      [...root.querySelectorAll(".wizard-nav button")][1] ?? null,
      "volgende-knop",
    );
    await clickIn(next);
    await clickIn(buttonWithText(root, WIZARD_COPY.backToStartLabel));
    await flushEffects();
    const resume = buttonWithText(root, START_COPY.resumeLabel);
    await clickIn(resume);
    assertEquals(onStartScreen(root), false);
    await clickIn(
      must(
        [...root.querySelectorAll(".rail-step")][0] ?? null,
        "contactstap",
      ),
    );
    const nameField = must(
      root.querySelector("#veld-basics-name"),
      "naamveld",
    );
    assertEquals(
      (nameField as unknown as { value: string }).value,
      "Giwan",
    );
  });
});

Deno.test("wizard app browser: an unload with answers triggers the native warning, an empty one does not", async () => {
  await withoutBindings(async () => {
    const capture = captureUnloadListeners();
    try {
      const root = renderApp();
      await flushEffects();
      assert(capture.listeners.length > 0, "de browser bewaakt beforeunload");
      assertEquals(capture.fire().prevented, false);
      await enterWizard(root);
      await typeIn(must(firstField(root), "naamveld"), "Giwan");
      const outcome = capture.fire();
      assertEquals(outcome.prevented, true);
      assertEquals(outcome.returnValue, "");
    } finally {
      capture.restore();
    }
  });
});

Deno.test("wizard app desktop: an unload with answers stays silent because the flush autosaves", async () => {
  await withDesktopBindings(async () => {
    const capture = captureUnloadListeners();
    try {
      const root = renderApp();
      await flushEffects();
      await enterWizard(root);
      await typeIn(must(firstField(root), "naamveld"), "Giwan");
      const outcome = capture.fire();
      assertEquals(outcome.prevented, false);
    } finally {
      capture.restore();
    }
  });
});

function fakePdfFile(bytes: Uint8Array) {
  return {
    size: bytes.byteLength,
    arrayBuffer: () =>
      Promise.resolve(
        bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        ),
      ),
  };
}

Deno.test("wizard app: opening a pdf lands in the wizard with a one-time success notice", async () => {
  await withoutBindings(async () => {
    const root = renderApp();
    await flushEffects();
    const bytes = await pdfWithConcept(fixtureConceptWithoutPhoto());
    const input = must(
      root.querySelector('input[type="file"]'),
      "pdf-invoer",
    );
    (input as unknown as { files: unknown[] }).files = [fakePdfFile(bytes)];
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await flushEffects();
    assertEquals(onStartScreen(root), false);
    const notice = must(root.querySelector(".notice--ok"), "geopend-melding");
    assert(notice.textContent.includes(WIZARD_COPY.pdfOpenedNotice));
    assertEquals(notice.getAttribute("role"), "status");
  });
});
