import type { Element } from "deno-dom";
import { h } from "preact";
import { assertEquals, assertIncludes } from "./assert.ts";
import {
  createPreactDocument,
  firstField,
  flushEffects,
  focusIn,
  renderInto,
} from "./preact-harness.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { ARROW_KEY, DIALOG_KEY } from "../src/constants/ui.ts";
import { defaultQuestions } from "../src/questions.ts";
import { createExportServices } from "../src/ui-preact/export-freshness.ts";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { contactStepIndex } from "../src/ui-preact/wizard-state.ts";
import type { ConceptFile } from "../src/types/session.ts";

interface ShortcutKeyOptions {
  ctrlKey?: boolean;
  altKey?: boolean;
}

function shortcutKeyEvent(
  key: string,
  { ctrlKey = true, altKey = true }: ShortcutKeyOptions = {},
): Event {
  const event = new Event("keydown", {
    bubbles: true,
    cancelable: true,
  }) as Event & {
    key: string;
    ctrlKey: boolean;
    altKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
  };
  event.key = key;
  event.ctrlKey = ctrlKey;
  event.altKey = altKey;
  event.metaKey = false;
  event.shiftKey = false;
  return event;
}

function plainKeyEvent(key: string): Event {
  return shortcutKeyEvent(key, { ctrlKey: false, altKey: false });
}

function renderWizard(
  saveNow?: () => Promise<void>,
  exportPdf?: (concept: ConceptFile) => Promise<null>,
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
    }) as never,
    DUTCH_LOCALE,
  );
  return { controller, root, doc, startIndex };
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

async function pressOn(
  target: Element,
  event: Event,
): Promise<void> {
  target.dispatchEvent(event);
  await flushEffects();
}

Deno.test("wizard shortcuts: ctrl+alt+right arrow advances one step", async () => {
  const { controller, root, startIndex } = renderWizard();
  await flushEffects();
  await pressOn(root, shortcutKeyEvent(ARROW_KEY.right));
  assertEquals(controller.snapshot().stepIndex, startIndex + 1);
});

Deno.test("wizard shortcuts: ctrl+alt+left arrow returns one step", async () => {
  const { controller, root, startIndex } = renderWizard();
  await flushEffects();
  await pressOn(root, shortcutKeyEvent(ARROW_KEY.right));
  await pressOn(root, shortcutKeyEvent(ARROW_KEY.left));
  assertEquals(controller.snapshot().stepIndex, startIndex);
});

Deno.test("wizard shortcuts: chords stay silent while typing in a field", async () => {
  const { controller, root, startIndex } = renderWizard();
  await flushEffects();
  const field = must(firstField(root), "tekstveld");
  await pressOn(field, shortcutKeyEvent(ARROW_KEY.right));
  assertEquals(controller.snapshot().stepIndex, startIndex);
});

Deno.test("wizard shortcuts: ctrl+alt+s saves the draft", async () => {
  let saves = 0;
  const { root } = renderWizard(() => {
    saves += 1;
    return Promise.resolve();
  });
  await flushEffects();
  await pressOn(root, shortcutKeyEvent("s"));
  assertEquals(saves, 1);
});

Deno.test("wizard shortcuts: ctrl+alt+e exports the pdf", async () => {
  const exported: ConceptFile[] = [];
  const { root } = renderWizard(undefined, (concept) => {
    exported.push(concept);
    return Promise.resolve(null);
  });
  await flushEffects();
  await pressOn(root, shortcutKeyEvent("e"));
  assertEquals(exported.length, 1);
});

Deno.test("wizard shortcuts: the export chord stays silent without export services", async () => {
  const { root, controller, startIndex } = renderWizard();
  await flushEffects();
  await pressOn(root, shortcutKeyEvent("e"));
  assertEquals(controller.snapshot().stepIndex, startIndex);
});

Deno.test("wizard shortcuts: next stays silent on the final step", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  const total = controller.snapshot().questions.steps.length;
  controller.goToStep(total - 1);
  await flushEffects();
  await pressOn(root, shortcutKeyEvent(ARROW_KEY.right));
  assertEquals(controller.snapshot().stepIndex, total - 1);
});

Deno.test("wizard shortcuts: question mark opens a dialog listing every shortcut", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await pressOn(root, plainKeyEvent("?"));
  const dialog = must(root.querySelector(".dialog"), "sneltoetsendialoog");
  assertEquals(dialog.getAttribute("role"), "dialog");
  const text = dialog.textContent ?? "";
  assertIncludes(text, "Ctrl+Alt");
  assertIncludes(text, "Sneltoetsen");
});

Deno.test("wizard shortcuts: escape closes the shortcuts dialog", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await pressOn(root, plainKeyEvent("?"));
  const dialog = must(root.querySelector(".dialog"), "sneltoetsendialoog");
  await pressOn(dialog, plainKeyEvent(DIALOG_KEY.escape));
  assertEquals(root.querySelector(".dialog"), null);
});
