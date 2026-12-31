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
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { defaultQuestions } from "../src/questions.ts";
import { detectRuntime } from "../src/runtime/detect-runtime.ts";
import { appSessionFactory } from "../src/ui-preact/app-session.ts";
import { WizardApp } from "../src/ui-preact/wizard-app.tsx";
import type {
  PwaRegistration,
  PwaServiceWorker,
  PwaServiceWorkerContainer,
} from "../src/types/pwa.ts";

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
  const createSession = appSessionFactory(detectRuntime());
  return renderInto(doc, h(WizardApp as never, { createSession }) as never);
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
    closeApp: () => Promise.resolve({ ok: true }),
    setUiLocale: () => Promise.resolve({ ok: true }),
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

function pwaUpdateHarness() {
  const listeners = new Map<string, () => void>();
  const worker: PwaServiceWorker = {
    postMessage: () => {},
  };
  const registration: PwaRegistration = {
    installing: null,
    waiting: worker,
    addEventListener: (type, listener) => listeners.set(type, listener),
  };
  const container: PwaServiceWorkerContainer = {
    controller: {},
    register: () => Promise.resolve(registration),
    addEventListener: (type, listener) => listeners.set(type, listener),
  };
  return { container, listeners };
}

async function withPwaServiceWorker(
  harness: ReturnType<typeof pwaUpdateHarness>,
  run: () => Promise<void>,
): Promise<void> {
  const navigatorTarget = globalThis.navigator as unknown as Record<
    string,
    unknown
  >;
  const original = Object.getOwnPropertyDescriptor(
    navigatorTarget,
    "serviceWorker",
  );
  Object.defineProperty(navigatorTarget, "serviceWorker", {
    value: harness.container,
    configurable: true,
  });
  try {
    await run();
  } finally {
    if (original) {
      Object.defineProperty(navigatorTarget, "serviceWorker", original);
    } else {
      delete navigatorTarget.serviceWorker;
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
  await clickIn(buttonWithText(root, UI_NL_NL.start.newCardTitle));
  assertEquals(onStartScreen(root), false);
}

Deno.test("wizard app browser: the toolbar reports PDF-only storage by default", async () => {
  await withoutBindings(async () => {
    const root = renderApp();
    await flushEffects();
    await enterWizard(root);

    assertEquals(
      root.querySelector(".app-topbar__storage")?.textContent,
      UI_NL_NL.storage.statePdfOnly,
    );
  });
});

Deno.test("wizard app desktop: the toolbar reports persistent device storage", async () => {
  await withDesktopBindings(async () => {
    const root = renderApp();
    await flushEffects();
    await enterWizard(root);

    assertEquals(
      root.querySelector(".app-topbar__storage")?.textContent,
      UI_NL_NL.storage.stateRemembered,
    );
  });
});

Deno.test("wizard app browser: the exit to start asks confirmation once answers exist and loses them honestly", async () => {
  await withoutBindings(async () => {
    const root = renderApp();
    await flushEffects();
    assertEquals(onStartScreen(root), true);
    await enterWizard(root);
    await clickIn(buttonWithText(root, UI_NL_NL.wizard.backToStartLabel));
    assertEquals(root.querySelector("dialog"), null);
    assertEquals(onStartScreen(root), true);

    await enterWizard(root);
    await typeIn(must(firstField(root), "naamveld"), "Giwan");
    await clickIn(buttonWithText(root, UI_NL_NL.wizard.backToStartLabel));
    const dialog = must(root.querySelector("dialog"), "dialoog");
    assert(
      dialog.textContent.includes(UI_NL_NL.wizard.backToStartConfirmMessage),
    );
    await clickIn(
      buttonWithText(root, UI_NL_NL.wizard.backToStartDiscardLabel),
    );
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
      [...root.querySelectorAll(".topbar-nav button")][1] ?? null,
      "volgende-knop",
    );
    await clickIn(next);
    await clickIn(buttonWithText(root, UI_NL_NL.wizard.backToStartLabel));
    assertEquals(root.querySelector("dialog"), null);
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
      [...root.querySelectorAll(".topbar-nav button")][1] ?? null,
      "volgende-knop",
    );
    await clickIn(next);
    await clickIn(buttonWithText(root, UI_NL_NL.wizard.backToStartLabel));
    await flushEffects();
    const resume = buttonWithText(root, UI_NL_NL.start.resumeLabel);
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

Deno.test("wizard app browser: the update notice can be dismissed without refreshing", async () => {
  await withoutBindings(async () => {
    const pwa = pwaUpdateHarness();
    await withPwaServiceWorker(pwa, async () => {
      const root = renderApp();
      await flushEffects();
      await enterWizard(root);
      await flushEffects();

      const notice = must(root.querySelector(".pwa-update"), "updatemelding");
      assert(notice.textContent.includes(UI_NL_NL.pwa.title));
      await clickIn(buttonWithText(root, UI_NL_NL.pwa.dismissAction));
      assertEquals(root.querySelector(".pwa-update"), null);
    });
  });
});

Deno.test("wizard app browser: update activation suppresses the native unload warning", async () => {
  await withoutBindings(async () => {
    const pwa = pwaUpdateHarness();
    await withPwaServiceWorker(pwa, async () => {
      const capture = captureUnloadListeners();
      try {
        const root = renderApp();
        await flushEffects();
        await enterWizard(root);
        await typeIn(must(firstField(root), "naamveld"), "Giwan");
        assertEquals(capture.fire().prevented, true);

        pwa.listeners.get("controllerchange")?.();

        assertEquals(capture.fire().prevented, false);
      } finally {
        capture.restore();
      }
    });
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

function conceptForActiveQuestions(versionOffset = 0) {
  const concept = fixtureConceptWithoutPhoto();
  const active = defaultQuestions();
  concept.questions = {
    id: active.id,
    version: active.version + versionOffset,
  };
  return concept;
}

async function choosePdf(root: Element, bytes: Uint8Array): Promise<void> {
  const input = must(
    root.querySelector('input[type="file"]'),
    "pdf-invoer",
  );
  (input as unknown as { files: unknown[] }).files = [fakePdfFile(bytes)];
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
}

Deno.test("wizard app: opening a pdf lands in the wizard with a one-time success notice", async () => {
  await withoutBindings(async () => {
    const root = renderApp();
    await flushEffects();
    const bytes = await pdfWithConcept(conceptForActiveQuestions());
    await choosePdf(root, bytes);
    assertEquals(onStartScreen(root), false);
    const notice = must(root.querySelector(".notice--ok"), "geopend-melding");
    assert(notice.textContent.includes(UI_NL_NL.wizard.pdfOpenedNotice));
    assertEquals(notice.getAttribute("role"), "status");
  });
});

Deno.test("wizard app: an unknown question set requires an explicit choice before opening", async () => {
  await withoutBindings(async () => {
    const root = renderApp();
    await flushEffects();
    const bytes = await pdfWithConcept(fixtureConceptWithoutPhoto());
    await choosePdf(root, bytes);

    assertEquals(onStartScreen(root), true);
    const dialog = must(
      root.querySelector("dialog"),
      "importconflict",
    );
    assert(dialog.textContent.includes(UI_NL_NL.wizard.importConflictTitle));
    assert(dialog.textContent.includes(UI_NL_NL.wizard.importConflictMessage));

    await clickIn(
      buttonWithText(root, UI_NL_NL.wizard.importConflictCancelLabel),
    );
    assertEquals(root.querySelector("dialog"), null);
    assertEquals(onStartScreen(root), true);
    assertEquals(root.querySelector(".notice--ok"), null);
  });
});

Deno.test("wizard app: continuing an unknown-set import opens matching qids without discarding the draft", async () => {
  await withoutBindings(async () => {
    const root = renderApp();
    await flushEffects();
    const bytes = await pdfWithConcept(fixtureConceptWithoutPhoto());
    await choosePdf(root, bytes);
    await clickIn(
      buttonWithText(root, UI_NL_NL.wizard.importConflictContinueLabel),
    );

    assertEquals(onStartScreen(root), false);
    assertEquals(root.querySelector("dialog"), null);
    const notice = must(root.querySelector(".notice--ok"), "geopend-melding");
    assert(notice.textContent.includes(UI_NL_NL.wizard.pdfOpenedNotice));
    const nameField = must(
      root.querySelector("#veld-basics-name"),
      "naamveld",
    );
    assertEquals(inputValue(nameField), "Ada");
    assertEquals(
      inputValue(
        must(root.querySelector("#veld-basics-name-last"), "achternaam"),
      ),
      "Example",
    );
  });
});

Deno.test("wizard app: same set with another version opens directly with an informative notice", async () => {
  await withoutBindings(async () => {
    const root = renderApp();
    await flushEffects();
    const bytes = await pdfWithConcept(conceptForActiveQuestions(1));
    await choosePdf(root, bytes);

    assertEquals(onStartScreen(root), false);
    assertEquals(root.querySelector("dialog"), null);
    const notice = must(root.querySelector(".notice--ok"), "versiemelding");
    assert(
      notice.textContent.includes(UI_NL_NL.wizard.questionSetUpdatedNotice),
    );
  });
});
