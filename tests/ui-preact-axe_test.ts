import type { Element } from "deno-dom";
import { h } from "preact";
import { assertEquals } from "./assert.ts";
import { assertNoAxeViolations, axeViolations } from "./axe-check.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  keydownIn,
  renderInto,
} from "./preact-harness.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { defaultQuestions } from "../src/questions.ts";
import { ConfirmDialog } from "../src/ui-preact/confirm-dialog.tsx";
import { DoneScreen } from "../src/ui-preact/done-screen.tsx";
import { StartScreen } from "../src/ui-preact/start-screen.tsx";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { contactStepIndex } from "../src/ui-preact/wizard-state.ts";
import type { ObjectUrls, PdfRenderPort } from "../src/types/application.ts";
import type { PreviewServices } from "../src/types/ui/preview.ts";

function shortcutHelpEvent(): Event {
  const event = new Event("keydown", {
    bubbles: true,
    cancelable: true,
  }) as Event & { key: string };
  event.key = "?";
  return event;
}

function fakeObjectUrls(): ObjectUrls {
  return {
    create: (bytes, mime) => `blob:axe-${bytes.byteLength}-${mime}`,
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

function renderWizard({ preview = false }: { preview?: boolean } = {}) {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "axe-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  if (preview) {
    controller.goToStep(questions.steps.length - 1);
  } else {
    controller.goToStep(contactStepIndex(questions));
  }
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(Wizard as never, {
      controller,
      preview: preview ? fakePreviewServices() : undefined,
    }) as never,
    DUTCH_LOCALE,
  );
  return { controller, root };
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

Deno.test("axe: de wizard-vraagstap is vrij van axe-schendingen", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await assertNoAxeViolations(root, "wizard-vraagstap");
});

Deno.test("axe: de wizard-previewstap is vrij van axe-schendingen", async () => {
  const { root } = renderWizard({ preview: true });
  await flushEffects();
  must(root.querySelector(".finish-step"), "previewscherm");
  await assertNoAxeViolations(root, "wizard-previewstap");
});

Deno.test("axe: de sneltoetsendialoog is vrij van axe-schendingen", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await keydownIn(root, shortcutHelpEvent());
  await assertNoAxeViolations(root, "sneltoetsendialoog");
});

Deno.test("axe: de bevestigingsdialoog is vrij van axe-schendingen", async () => {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h("div", {}, [
      h("button", { id: "sibling" }, "buiten de dialoog"),
      h(ConfirmDialog as never, {
        title: "Gegevens wissen?",
        message: "Alleen de pdf blijft over.",
        confirmLabel: "Ja, afronden",
        cancelLabel: "Annuleren",
        onConfirm: () => {},
        onCancel: () => {},
      }) as never,
    ]) as never,
  );
  await flushEffects();
  await assertNoAxeViolations(root, "bevestigingsdialoog");
});

Deno.test("axe: het startschermaf is vrij van axe-schendingen", async () => {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(StartScreen as never, {
      storedConcept: null,
      onNew: () => {},
      onResume: () => {},
      onOpenPdf: () => Promise.resolve(),
    }) as never,
  );
  await flushEffects();
  await assertNoAxeViolations(root, "startschermaf");
});

Deno.test("axe: het afrondscherm is vrij van axe-schendingen", async () => {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(DoneScreen as never, {
      onNew: () => {},
      onOpenPdf: () => Promise.resolve(),
    }) as never,
  );
  await flushEffects();
  await assertNoAxeViolations(root, "afrondscherm");
});

Deno.test("axe: de controlesignalering vangt een opzettelijke schending", async () => {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h("main", {}, [
      h("h1", {}, "Titel"),
      h("img", { src: "x.png" }),
      h("input", { type: "text" }),
      h("button", {}, ""),
    ]) as never,
  );
  await flushEffects();
  const results = await axeViolations(root);
  const ids = results.violations.map((violation) => violation.id);
  assertEquals(ids.includes("image-alt"), true);
  assertEquals(ids.includes("label"), true);
  assertEquals(ids.includes("button-name"), true);
});

Deno.test("axe: de sjabloonpagina is vrij van axe-schendingen", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const buttons = [
    ...root.querySelectorAll(".app-sidebar__foot button"),
  ] as Element[];
  const templateButton = must(
    buttons.find((button) => button.textContent === "Sjabloon") ?? null,
    "sjabloonknop",
  );
  await clickIn(templateButton);
  await flushEffects();
  await assertNoAxeViolations(root, "sjabloonpagina");
});
