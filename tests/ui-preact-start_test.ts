import type { Element } from "deno-dom";
import { h } from "preact";
import { assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  focusedInHarness,
  renderInto,
} from "./preact-harness.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { MAX_PDF_BYTES } from "../src/constants/pdf.ts";
import type { ConceptFile } from "../src/types/session.ts";
import { StartScreen } from "../src/ui-preact/start-screen.tsx";

function conceptFixture(): ConceptFile {
  const now = "2026-02-03T04:05:06.000Z";
  return {
    schemaVersion: 1,
    questions: { id: "test", version: 1 },
    answers: { "basics.name": "Giwan" },
    ui: { lastStepId: "contact" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
  };
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function buttons(root: Element): Element[] {
  return [...root.querySelectorAll("button")] as Element[];
}

function buttonWithText(root: Element, text: string): Element {
  const found = buttons(root).find((button) =>
    button.textContent.trim() === text
  );
  return must(found ?? null, `knop '${text}'`);
}

function startHarness(
  props: Partial<Parameters<typeof StartScreen>[0]> = {},
) {
  const calls = { newCalls: 0, resumeCalls: 0, opened: [] as Uint8Array[] };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(StartScreen as never, {
      storedConcept: null,
      onNew: () => {
        calls.newCalls += 1;
      },
      onResume: () => {
        calls.resumeCalls += 1;
      },
      onOpenPdf: (bytes: Uint8Array) => {
        calls.opened.push(bytes);
        return Promise.resolve();
      },
      ...props,
    }) as never,
  );
  return { root, calls };
}

function selectFile(input: Element, file: unknown): void {
  (input as unknown as { files: unknown[] }).files = [file];
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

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

Deno.test("start screen: the open card renders without a resume card when nothing is stored", () => {
  const { root } = startHarness();
  must(buttonWithText(root, UI_NL_NL.start.newCardTitle), "nieuw-knop");
  must(buttonWithText(root, UI_NL_NL.start.pdfPickerLabel), "open-knop");
  assertEquals(root.textContent.includes(UI_NL_NL.start.resumeTitle), false);
});

Deno.test("start screen: a site href renders the back link, the web badge and the privacy link", () => {
  const { root } = startHarness({ siteHref: "../", webRuntime: true });
  const back = must(root.querySelector("a.start-back"), "teruglink");
  assertEquals(back.getAttribute("href"), "../");
  assertIncludes(root.textContent, UI_NL_NL.start.localBrowserBadge);
  const privacy = must(
    root.querySelector("a.start-facts__link"),
    "privacylink",
  );
  assertEquals(privacy.getAttribute("href"), "../nl/privacy-en-gegevens/");
});

Deno.test("start screen: without a site href the badge names the device and no site links render", () => {
  const { root } = startHarness({ webRuntime: false });
  assertEquals(root.querySelector("a.start-back"), null);
  assertEquals(root.querySelector("a.start-facts__link"), null);
  assertIncludes(root.textContent, UI_NL_NL.start.localDeviceBadge);
});

Deno.test("start screen: the new card hints at the step count", () => {
  const { root } = startHarness({ stepCount: 7 });
  assertIncludes(root.textContent, UI_NL_NL.start.stepsHint(7));
});

Deno.test("start screen: visible cv abbreviations carry their expansion", () => {
  const { root } = startHarness();
  const abbreviations = [...root.querySelectorAll("abbr")] as Element[];

  assertEquals(abbreviations.length > 0, true);
  for (const abbreviation of abbreviations) {
    assertEquals(abbreviation.getAttribute("title"), "curriculum vitae");
  }
});

Deno.test("start screen: a stored concept shows the resume card with only the save time, no name", () => {
  const { root } = startHarness({ storedConcept: conceptFixture() });
  must(buttonWithText(root, UI_NL_NL.start.resumeLabel), "hervat-knop");
  must(buttonWithText(root, UI_NL_NL.start.wipeLabel), "wis-knop");
  assertIncludes(root.textContent, "Laatst opgeslagen op");
  assertEquals(root.textContent.includes("Giwan"), false);
});

Deno.test("start screen: new without a stored concept calls onNew directly", async () => {
  const { root, calls } = startHarness();
  await clickIn(buttonWithText(root, UI_NL_NL.start.newCardTitle));
  assertEquals(calls.newCalls, 1);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("start screen: resume calls onResume", async () => {
  const { root, calls } = startHarness({ storedConcept: conceptFixture() });
  await clickIn(buttonWithText(root, UI_NL_NL.start.resumeLabel));
  assertEquals(calls.resumeCalls, 1);
});

Deno.test("start screen: new with a stored concept asks confirmation before wiping it", async () => {
  const { root, calls } = startHarness({ storedConcept: conceptFixture() });
  await clickIn(buttonWithText(root, UI_NL_NL.start.newCardTitle));
  assertEquals(calls.newCalls, 0);
  const dialog = must(root.querySelector('[role="dialog"]'), "bevestigdialoog");
  assertIncludes(dialog.textContent, UI_NL_NL.start.newConfirmTitle);
  assertIncludes(dialog.textContent, UI_NL_NL.start.wipeConfirmMessage);
  await clickIn(buttonWithText(root, UI_NL_NL.start.wipeCancelLabel));
  assertEquals(calls.newCalls, 0);
  await clickIn(buttonWithText(root, UI_NL_NL.start.newCardTitle));
  await clickIn(buttonWithText(root, UI_NL_NL.start.newConfirmLabel));
  assertEquals(calls.newCalls, 1);
});

Deno.test("start screen: wipe asks confirmation and only confirmed wipe calls onNew", async () => {
  const { root, calls } = startHarness({ storedConcept: conceptFixture() });
  await clickIn(buttonWithText(root, UI_NL_NL.start.wipeLabel));
  assertEquals(calls.newCalls, 0);
  await clickIn(buttonWithText(root, UI_NL_NL.start.wipeCancelLabel));
  assertEquals(calls.newCalls, 0);
  await clickIn(buttonWithText(root, UI_NL_NL.start.wipeLabel));
  await clickIn(buttonWithText(root, UI_NL_NL.start.wipeConfirmLabel));
  assertEquals(calls.newCalls, 1);
});

Deno.test("start screen: browse-only shows stored metadata but no editing or deletion actions", () => {
  const { root } = startHarness({
    readOnly: true,
    onTakeOver: () => Promise.resolve(false),
    storedDrafts: [{
      draftId: "draft-one",
      questionSetId: "test",
      questionSetVersion: 1,
      createdAt: "2026-02-03T04:05:06.000Z",
      updatedAt: "2026-02-03T04:05:06.000Z",
      hasPhoto: false,
      answerCount: 3,
      storageSchemaVersion: 1,
    }],
  });
  assertIncludes(root.textContent, UI_NL_NL.tabs.browseNotice);
  assertIncludes(root.textContent, "Laatst opgeslagen op");
  assertEquals(root.textContent.includes(UI_NL_NL.start.newCardTitle), false);
  assertEquals(root.textContent.includes(UI_NL_NL.start.resumeLabel), false);
  assertEquals(
    root.textContent.includes(UI_NL_NL.start.deleteDraftLabel),
    false,
  );
  assertIncludes(root.textContent, UI_NL_NL.tabs.takeoverShortLabel);
});

Deno.test("start screen: the pdf file input is hidden, pdf-only and excluded from tab order", () => {
  const { root } = startHarness();
  const input = must(
    root.querySelector('input[type="file"]'),
    "pdf-invoer",
  );
  assertEquals(input.getAttribute("accept"), "application/pdf");
  assertEquals(input.getAttribute("class"), "visually-hidden");
  assertEquals(input.getAttribute("tabindex"), "-1");
  assertEquals(input.getAttribute("aria-hidden"), "true");
});

Deno.test("start screen: a valid file selection reaches onOpenPdf with its bytes", async () => {
  const { root, calls } = startHarness();
  const input = must(root.querySelector('input[type="file"]'), "pdf-invoer");
  selectFile(input, fakePdfFile(new Uint8Array([37, 80, 68, 70])));
  await flushEffects();
  assertEquals(calls.opened.length, 1);
  assertEquals([...calls.opened[0]], [37, 80, 68, 70]);
});

Deno.test("start screen: an oversized pdf shows the exact too-large message and never reaches onOpenPdf", async () => {
  const { root, calls } = startHarness();
  const input = must(root.querySelector('input[type="file"]'), "pdf-invoer");
  selectFile(input, {
    size: MAX_PDF_BYTES + 1,
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
  });
  await flushEffects();
  assertEquals(calls.opened.length, 0);
  const alert = must(root.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(alert.textContent, "Dit PDF-bestand is te groot.");
});

Deno.test("start screen: a rejected import shows the exact prefixed Dutch error", async () => {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(StartScreen as never, {
      storedConcept: null,
      onNew: () => {},
      onResume: () => {},
      onOpenPdf: () =>
        Promise.reject(new Error("Deze pdf is niet door CV-Maker gemaakt.")),
    }) as never,
  );
  const input = must(root.querySelector('input[type="file"]'), "pdf-invoer");
  selectFile(input, fakePdfFile(new Uint8Array([37, 80, 68, 70])));
  await flushEffects();
  const alert = must(root.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(
    alert.textContent,
    "CV openen mislukt: Deze pdf is niet door CV-Maker gemaakt.",
  );
});

Deno.test("start screen: a failing wipe shows the exact prefixed wipe error", async () => {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(StartScreen as never, {
      storedConcept: null,
      onNew: () => Promise.reject(new Error("schijf vol")),
      onResume: () => {},
      onOpenPdf: () => Promise.resolve(),
    }) as never,
  );
  await clickIn(buttonWithText(root, UI_NL_NL.start.newCardTitle));
  await flushEffects();
  const alert = must(root.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(alert.textContent, "Wissen mislukt: schijf vol");
});

Deno.test("start screen: the screen title receives focus on mount", async () => {
  const { root } = startHarness();
  await flushEffects();
  const title = must(root.querySelector("h1.screen-title"), "screen-title");
  assertEquals(focusedInHarness() === title, true);
  assertEquals(title.getAttribute("tabindex"), "-1");
});

Deno.test("start screen: the document title names the start screen", async () => {
  startHarness();
  await flushEffects();
  assertEquals(document.title, `${UI_NL_NL.start.heading} — CV-Maker`);
});
