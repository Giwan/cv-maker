import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  firstField,
  flushEffects,
  focusedInHarness,
  focusIn,
  keydownIn,
  renderInto,
} from "./preact-harness.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { ARROW_KEY } from "../src/constants/ui.ts";
import { KEYBOARD_ICON_PATH } from "../src/constants/icons.ts";
import { defaultQuestions } from "../src/questions.ts";
import { createExportServices } from "../src/ui-preact/export-freshness.ts";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { contactStepIndex } from "../src/ui-preact/wizard-state.ts";
import type { ObjectUrls, PdfRenderPort } from "../src/types/application.ts";
import type { PreviewServices } from "../src/types/ui/preview.ts";
import type { ConceptFile } from "../src/types/session.ts";

interface ShortcutKeyOptions {
  ctrlKey?: boolean;
  altKey?: boolean;
  code?: string;
}

function shortcutKeyEvent(
  key: string,
  { ctrlKey = false, altKey = true, code = key }: ShortcutKeyOptions = {},
): Event {
  const event = new Event("keydown", {
    bubbles: true,
    cancelable: true,
  }) as Event & {
    key: string;
    code: string;
    ctrlKey: boolean;
    altKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
  };
  event.key = key;
  event.code = code;
  event.ctrlKey = ctrlKey;
  event.altKey = altKey;
  event.metaKey = false;
  event.shiftKey = false;
  return event;
}

function plainKeyEvent(key: string): Event {
  return shortcutKeyEvent(key, { altKey: false });
}

async function cancelIn(element: Element): Promise<void> {
  element.dispatchEvent(
    new Event("cancel", {
      bubbles: true,
      cancelable: true,
    }),
  );
  await flushEffects();
}

function fakeObjectUrls(): ObjectUrls {
  let counter = 0;
  return {
    create: (bytes, mime) => {
      counter += 1;
      return `blob:fake-${counter}-${mime}-${bytes.byteLength}`;
    },
    revoke: () => {},
  };
}

function fakePreviewServices(): PreviewServices {
  const port: PdfRenderPort = {
    render: () =>
      Promise.resolve({
        bytes: new Uint8Array([37, 80, 68, 70]),
        pageCount: 1,
      }),
  };
  return { port, urls: fakeObjectUrls() };
}

function renderWizard(
  saveNow?: () => Promise<void>,
  exportPdf?: (concept: ConceptFile) => Promise<null>,
  preview?: PreviewServices,
) {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "shortcut-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  const startIndex = contactStepIndex(questions);
  controller.goToStep(startIndex);
  const exportServices = exportPdf === undefined
    ? undefined
    : createExportServices({
      writesBeforeReturning: false,
      exportPdf,
    });
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(Wizard as never, {
      controller,
      saveNow,
      exportServices,
      preview,
    }) as never,
    DUTCH_LOCALE,
  );
  return { controller, root, doc, startIndex, questions };
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

Deno.test("wizard shortcuts: alt+right arrow advances one step", async () => {
  const { controller, root, startIndex } = renderWizard();
  await flushEffects();
  await keydownIn(root, shortcutKeyEvent(ARROW_KEY.right));
  assertEquals(controller.snapshot().stepIndex, startIndex + 1);
});

Deno.test("wizard shortcuts: alt+left arrow returns one step", async () => {
  const { controller, root, startIndex } = renderWizard();
  await flushEffects();
  await keydownIn(root, shortcutKeyEvent(ARROW_KEY.right));
  await keydownIn(root, shortcutKeyEvent(ARROW_KEY.left));
  assertEquals(controller.snapshot().stepIndex, startIndex);
});

Deno.test("wizard shortcuts: chords stay silent while typing in a field", async () => {
  const { controller, root, startIndex } = renderWizard();
  await flushEffects();
  const field = must(firstField(root), "tekstveld");
  await keydownIn(field, shortcutKeyEvent(ARROW_KEY.right));
  assertEquals(controller.snapshot().stepIndex, startIndex);
});

Deno.test("wizard shortcuts: ctrl+alt chords no longer navigate", async () => {
  const { controller, root, startIndex } = renderWizard();
  await flushEffects();
  await keydownIn(
    root,
    shortcutKeyEvent(ARROW_KEY.right, { ctrlKey: true, altKey: true }),
  );
  assertEquals(controller.snapshot().stepIndex, startIndex);
});

Deno.test("wizard shortcuts: alt+a adds a work experience entry", async () => {
  const { controller, root, questions } = renderWizard();
  await flushEffects();
  const workIndex = questions.steps.findIndex((step) => step.id === "werk");
  controller.goToStep(workIndex);
  await flushEffects();
  assertEquals(root.querySelectorAll(".group-instance").length, 0);

  await keydownIn(root, shortcutKeyEvent("a", { code: "KeyA" }));
  await flushEffects();
  assertEquals(root.querySelectorAll(".group-instance").length, 1);
});

Deno.test("wizard shortcuts: alt+a stays silent on a step without groups", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await keydownIn(root, shortcutKeyEvent("a", { code: "KeyA" }));
  assertEquals(root.querySelectorAll(".group-instance").length, 0);
  assertEquals(root.querySelector(".group-add"), null);
});

Deno.test("wizard shortcuts: alt+p toggles the preview rail", async () => {
  const { root } = renderWizard(undefined, undefined, fakePreviewServices());
  await flushEffects();
  const rail = must(root.querySelector(".preview-rail"), "voorbeeldrail");
  assertEquals(rail.classList.contains("preview-rail--open"), false);

  await keydownIn(root, shortcutKeyEvent("p", { code: "KeyP" }));
  await flushEffects();
  assertEquals(rail.classList.contains("preview-rail--open"), true);

  await keydownIn(root, shortcutKeyEvent("p", { code: "KeyP" }));
  await flushEffects();
  assertEquals(rail.classList.contains("preview-rail--open"), false);
});

Deno.test("wizard shortcuts: next stays silent on the final step", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  const total = controller.snapshot().questions.steps.length;
  controller.goToStep(total - 1);
  await flushEffects();
  await keydownIn(root, shortcutKeyEvent(ARROW_KEY.right));
  assertEquals(controller.snapshot().stepIndex, total - 1);
});

Deno.test("wizard shortcuts: the sidebar button opens help and regains focus on close", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const button = must(
    root.querySelector(".sidebar-shortcuts"),
    "sneltoetsenknop",
  );

  assertEquals(button.getAttribute("aria-haspopup"), "dialog");
  assertEquals(button.querySelector("kbd")?.textContent, "?");
  assertEquals(
    button.querySelector("path")?.getAttribute("d"),
    KEYBOARD_ICON_PATH,
  );
  assertIncludes(button.textContent, "Sneltoetsen");

  focusIn(button);
  await clickIn(button);
  const dialog = must(root.querySelector(".dialog"), "sneltoetsendialoog");
  await cancelIn(dialog);

  assert(root.querySelector(".dialog") === null);
  assert(focusedInHarness() === button);
});

Deno.test("wizard shortcuts: question mark opens a dialog listing every shortcut", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await keydownIn(root, plainKeyEvent("?"));
  const dialog = must(root.querySelector(".dialog"), "sneltoetsendialoog");
  assertEquals(dialog.tagName, "DIALOG");
  assertEquals(dialog.getAttribute("open"), "");
  assertEquals(dialog.getAttribute("role"), null);
  const text = dialog.textContent ?? "";
  assertIncludes(text, "Alt");
  assertIncludes(text, "Sneltoetsen");
});

Deno.test("wizard shortcuts: escape closes the shortcuts dialog", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await keydownIn(root, plainKeyEvent("?"));
  const dialog = must(root.querySelector(".dialog"), "sneltoetsendialoog");
  await cancelIn(dialog);
  assertEquals(root.querySelector(".dialog"), null);
});
