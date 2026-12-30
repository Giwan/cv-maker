import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import { BROWSER_TAB_STATUS } from "../src/constants/browser-tabs.ts";
import { BRITISH_ENGLISH_LOCALE } from "../src/constants/locale.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { errorText } from "../src/locales.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import {
  TabTakenOverNotice,
  TakeoverFailedNotice,
} from "../src/ui-preact/tab-taken-over-notice.tsx";
import type { BrowserTabStatus } from "../src/types/browser-tabs.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type {
  ExportServices,
  PdfExportResult,
} from "../src/types/ui/export.ts";
import {
  clickIn,
  createPreactDocument,
  disabledOf,
  flushEffects,
  renderInto,
  rootOf,
} from "./preact-harness.ts";

function conceptFixture(): ConceptFile {
  const now = "2026-02-03T04:05:06.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    questions: { id: "test", version: 1 },
    answers: { "basics.name": "Giwan" },
    ui: { lastStepId: "afronden" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
  };
}

function exportServicesFixture(
  exportPdf: (concept: ConceptFile) => Promise<PdfExportResult | null>,
): ExportServices {
  return {
    port: { writesBeforeReturning: false, exportPdf },
    hasExportForDraft: () => false,
    hasCurrentExportForDraft: () => false,
    hasUnexportedAnswers: () => true,
  };
}

const EXPORT_PATH = "/tmp/export.pdf";

function renderNotice(
  doc: ReturnType<typeof createPreactDocument>,
  props: {
    status?: BrowserTabStatus;
    concept?: ConceptFile | null;
    exportServices?: ExportServices;
    onExit?: () => void;
  } = {},
) {
  return renderInto(
    doc,
    h(TabTakenOverNotice, {
      status: props.status ?? BROWSER_TAB_STATUS.takenOver,
      concept: props.concept === undefined ? conceptFixture() : props.concept,
      exportServices: props.exportServices,
      onExit: props.onExit ?? (() => {}),
    }),
    BRITISH_ENGLISH_LOCALE,
  );
}

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  );
  if (!found) throw new Error(`knop '${text}' ontbreekt in de testfixture`);
  return found;
}

Deno.test("TakeoverFailedNotice: shows the failure only when failed", () => {
  const hidden = createPreactDocument();
  renderInto(
    hidden,
    h(TakeoverFailedNotice, { failed: false }),
    BRITISH_ENGLISH_LOCALE,
  );
  assert(
    !rootOf(hidden).textContent.includes(UI_EN_GB.tabs.takeoverFailed),
    "a successful takeover must not show the failure",
  );

  const shown = createPreactDocument();
  renderInto(
    shown,
    h(TakeoverFailedNotice, { failed: true }),
    BRITISH_ENGLISH_LOCALE,
  );
  assert(
    rootOf(shown).textContent.includes(UI_EN_GB.tabs.takeoverFailed),
    "a failed takeover must show the failure",
  );
});

Deno.test("TabTakenOverNotice: renders nothing for a writable tab status", () => {
  const doc = createPreactDocument();
  const root = renderNotice(doc, { status: BROWSER_TAB_STATUS.writer });
  assert(
    !root.innerHTML.includes("tab-takeover"),
    "a writable tab must not show the takeover notice",
  );
});

Deno.test("TabTakenOverNotice: shows title, body and exit for a read-only tab", async () => {
  const doc = createPreactDocument();
  let exited = false;
  const root = renderNotice(doc, {
    status: BROWSER_TAB_STATUS.handingOver,
    onExit: () => {
      exited = true;
    },
  });

  assert(
    root.textContent.includes(UI_EN_GB.tabs.takenOverTitle),
    "the notice must show the title",
  );
  assert(
    root.textContent.includes(UI_EN_GB.tabs.takenOverBody),
    "the notice must show the body",
  );
  assertEquals(
    root.querySelectorAll(".tab-takeover").length,
    1,
    "the notice must render one aside",
  );
  await clickIn(buttonWithText(root, UI_EN_GB.tabs.exitLabel));
  assertEquals(exited, true, "the exit button must call onExit");
});

Deno.test("TabTakenOverNotice: hides the export button without a concept", () => {
  const doc = createPreactDocument();
  const root = renderNotice(doc, { concept: null });
  assert(
    !root.textContent.includes(UI_EN_GB.tabs.downloadLabel),
    "without a concept there is nothing to export",
  );
});

Deno.test("TabTakenOverNotice: hides the export button without export services", () => {
  const doc = createPreactDocument();
  const root = renderNotice(doc, { exportServices: undefined });
  assert(
    !root.textContent.includes(UI_EN_GB.tabs.downloadLabel),
    "without export services there is no export button",
  );
});

Deno.test("TabTakenOverNotice: exports and shows the success status", async () => {
  const doc = createPreactDocument();
  let exported = false;
  const root = renderNotice(doc, {
    exportServices: exportServicesFixture(() => {
      exported = true;
      return Promise.resolve({
        pageCount: 1,
        path: EXPORT_PATH,
        written: true,
      });
    }),
  });
  await flushEffects();

  await clickIn(buttonWithText(root, UI_EN_GB.tabs.downloadLabel));
  assertEquals(exported, true, "the download button must start the export");
  assert(
    root.textContent.includes(
      UI_EN_GB.preview.exportSuccessText(EXPORT_PATH),
    ),
    "a successful export must show the success status",
  );
});

Deno.test("TabTakenOverNotice: shows the cancelled status when the export returns nothing", async () => {
  const doc = createPreactDocument();
  const root = renderNotice(doc, {
    exportServices: exportServicesFixture(() => Promise.resolve(null)),
  });
  await flushEffects();

  await clickIn(buttonWithText(root, UI_EN_GB.tabs.downloadLabel));
  assert(
    root.textContent.includes(UI_EN_GB.finish.exportCancelledText),
    "a cancelled export must show the cancelled status",
  );
});

Deno.test("TabTakenOverNotice: shows the error when the export fails", async () => {
  const doc = createPreactDocument();
  const cause = new Error("boom");
  const root = renderNotice(doc, {
    exportServices: exportServicesFixture(() => Promise.reject(cause)),
  });
  await flushEffects();

  await clickIn(buttonWithText(root, UI_EN_GB.tabs.downloadLabel));
  const expected = UI_EN_GB.preview.exportFailedText(
    errorText(cause, UI_EN_GB),
  );
  assert(
    root.textContent.includes(expected),
    "a failed export must show the error",
  );
});

Deno.test("TabTakenOverNotice: disables the export button while busy", async () => {
  const doc = createPreactDocument();
  const root = renderNotice(doc, {
    exportServices: exportServicesFixture(() => new Promise(() => {})),
  });
  await flushEffects();

  const button = buttonWithText(root, UI_EN_GB.tabs.downloadLabel);
  await clickIn(button);
  assertEquals(
    disabledOf(button),
    true,
    "the export button must be disabled while the export runs",
  );
});
