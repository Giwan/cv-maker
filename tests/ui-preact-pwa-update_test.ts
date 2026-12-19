import type { Element } from "deno-dom";
import { h } from "preact";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { QID } from "../src/constants/qids.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { ExportServices } from "../src/types/ui/export.ts";
import { PwaUpdateNotice } from "../src/ui-preact/pwa-update-notice.tsx";
import { createExportServices } from "../src/ui-preact/export-freshness.ts";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  focusedInHarness,
  focusIn,
  renderInto,
} from "./preact-harness.ts";
import { defaultQuestions } from "../src/questions.ts";

let draftSerial = 0;

function nextCreatedAt(): string {
  draftSerial += 1;
  return new Date(Date.UTC(2024, 0, draftSerial)).toISOString();
}

function conceptFixture(
  answers: ConceptFile["answers"] = { [QID.name]: "Giwan" },
): ConceptFile {
  const createdAt = nextCreatedAt();
  return {
    schemaVersion: SCHEMA_VERSION,
    questions: { id: "test", version: 1 },
    answers,
    ui: { lastStepId: "afronden" },
    meta: { createdAt, updatedAt: createdAt, appVersion: "test" },
  };
}

function successfulExportServices(
  calls: { exports: ConceptFile[] },
): ExportServices {
  return createExportServices({
    writesBeforeReturning: true,
    exportPdf: (concept) => {
      calls.exports.push(concept);
      return Promise.resolve({ pageCount: 1, written: true });
    },
  });
}

function browserDownloadExportServices(
  calls: { exports: ConceptFile[] },
): ExportServices {
  return createExportServices({
    writesBeforeReturning: false,
    exportPdf: (concept) => {
      calls.exports.push(concept);
      return Promise.resolve({
        pageCount: 1,
        fileName: "CV - Giwan.pdf",
        written: false,
      });
    },
  });
}

function failingExportServices(): ExportServices {
  return createExportServices({
    writesBeforeReturning: true,
    exportPdf: () => Promise.reject(new Error("disk full")),
  });
}

function cancelledExportServices(): ExportServices {
  return createExportServices({
    writesBeforeReturning: true,
    exportPdf: () => Promise.resolve(null),
  });
}

function renderNotice(options: {
  concept?: ConceptFile;
  exportServices?: ExportServices | null;
}) {
  const concept = options.concept ?? conceptFixture();
  const exportServices = "exportServices" in options
    ? options.exportServices ?? undefined
    : successfulExportServices({ exports: [] });
  const calls = { applied: 0, dismissed: 0 };
  const controller = {
    applyUpdate: () => {
      calls.applied += 1;
      return Promise.resolve();
    },
  };
  const sessionController = createSessionController({
    questions: defaultQuestions(),
    appVersion: "test",
    initialConcept: concept,
  });
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h("div", {}, [
      h("button", { type: "button" }, "Focus start"),
      h(PwaUpdateNotice as never, {
        sessionController,
        exportServices,
        controller,
        onDismiss: () => {
          calls.dismissed += 1;
        },
      }),
    ]) as never,
  );
  return { calls, root };
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function buttonWithText(root: Element, text: string): Element | null {
  return [...root.querySelectorAll("button")].find((element) =>
    element.textContent.trim() === text
  ) as Element | undefined ?? null;
}

Deno.test("de updatemelding kan worden weggeklikt", async () => {
  const { calls, root } = renderNotice({});

  assertIncludes(root.textContent ?? "", UI_NL_NL.pwa.unsavedBody);
  const priorFocus = must(
    buttonWithText(root, "Focus start"),
    "eerdere focusknop",
  );
  focusIn(priorFocus);
  await flushEffects();
  const dismiss = buttonWithText(root, UI_NL_NL.pwa.dismissAction);
  assert(dismiss, "De melding heeft geen afsluitknop");
  await clickIn(dismiss);

  assertEquals(calls.dismissed, 1);
  assertEquals(calls.applied, 0);
  assert(Object.is(focusedInHarness(), priorFocus));
});

Deno.test("de updatemelding toont geen pdf-actie zonder antwoorden", async () => {
  const { calls, root } = renderNotice({ concept: conceptFixture({}) });

  assertIncludes(root.textContent ?? "", UI_NL_NL.pwa.emptyBody);
  assert(
    !buttonWithText(root, UI_NL_NL.pwa.saveAction),
    "Lege concepten mogen geen pdf-actie tonen",
  );

  await clickIn(buttonWithText(root, UI_NL_NL.pwa.refreshAction));

  assertEquals(calls.applied, 1);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("de updatemelding verbergt de pdf-actie zonder exportservice", () => {
  const { root } = renderNotice({ exportServices: null });

  assert(
    !buttonWithText(root, UI_NL_NL.pwa.saveAction),
    "Zonder exportservice mag geen pdf-actie zichtbaar zijn",
  );
});

Deno.test("pdf opslaan vanuit de updatemelding ververst niet meteen", async () => {
  const exportCalls = { exports: [] as ConceptFile[] };
  const concept = conceptFixture();
  const { calls, root } = renderNotice({
    concept,
    exportServices: successfulExportServices(exportCalls),
  });

  const save = buttonWithText(root, UI_NL_NL.pwa.saveAction);
  assert(save, "De pdf-actie ontbreekt");
  await clickIn(save);

  assertEquals(exportCalls.exports.length, 1);
  assertEquals(calls.applied, 0);
  assertIncludes(root.textContent ?? "", UI_NL_NL.pwa.exportedBody);
  assertEquals(
    focusedInHarness()?.textContent.trim(),
    UI_NL_NL.pwa.refreshAction,
  );

  const refresh = buttonWithText(root, UI_NL_NL.pwa.refreshAction);
  assert(refresh, "De verversknop ontbreekt");
  await clickIn(refresh);

  assertEquals(calls.applied, 1);
  assert(
    !root.querySelector('[role="dialog"]'),
    "Er mag geen bevestiging openen",
  );
});

Deno.test("verversen met niet-geexporteerde antwoorden vraagt eerst om bevestiging", async () => {
  const { calls, root } = renderNotice({});

  const refresh = buttonWithText(root, UI_NL_NL.pwa.refreshAction);
  assert(refresh, "De verversknop ontbreekt");
  await clickIn(refresh);

  const dialog = must(
    root.querySelector('[role="dialog"]'),
    "bevestigingsdialoog",
  );
  assertIncludes(dialog.textContent ?? "", UI_NL_NL.pwa.confirmMessage);
  assertEquals(calls.applied, 0);

  const discard = buttonWithText(dialog, UI_NL_NL.pwa.confirmRefreshLabel);
  assert(discard, "De dialoog heeft geen ververs-zonder-opslaan-knop");
  await clickIn(discard);

  assertEquals(calls.applied, 1);
});

Deno.test("opslaan en verversen in de bevestiging exporteert eerst de pdf", async () => {
  const exportCalls = { exports: [] as ConceptFile[] };
  const { calls, root } = renderNotice({
    exportServices: successfulExportServices(exportCalls),
  });

  const refresh = buttonWithText(root, UI_NL_NL.pwa.refreshAction);
  assert(refresh, "De verversknop ontbreekt");
  await clickIn(refresh);

  const dialog = must(
    root.querySelector('[role="dialog"]'),
    "bevestigingsdialoog",
  );
  const saveAndRefresh = buttonWithText(dialog, UI_NL_NL.pwa.confirmSaveLabel);
  assert(saveAndRefresh, "De dialoog heeft geen opslaan-en-verversen-knop");
  await clickIn(saveAndRefresh);

  assertEquals(exportCalls.exports.length, 1);
  assertEquals(calls.applied, 1);
});

Deno.test("een gestarte browserdownload ververst pas nadat de gebruiker het kan controleren", async () => {
  const exportCalls = { exports: [] as ConceptFile[] };
  const { calls, root } = renderNotice({
    exportServices: browserDownloadExportServices(exportCalls),
  });

  const refresh = buttonWithText(root, UI_NL_NL.pwa.refreshAction);
  assert(refresh, "De verversknop ontbreekt");
  await clickIn(refresh);

  const dialog = must(
    root.querySelector('[role="dialog"]'),
    "bevestigingsdialoog",
  );
  const save = buttonWithText(dialog, UI_NL_NL.pwa.saveAction);
  assert(save, "De dialoog heeft geen pdf-opslaan-knop");
  assert(
    !buttonWithText(dialog, UI_NL_NL.pwa.confirmSaveLabel),
    "Een browserdownload mag geen verversbelofte tonen",
  );
  await clickIn(save);

  assertEquals(exportCalls.exports.length, 1);
  assertEquals(calls.applied, 0);
  assertEquals(root.querySelector('[role="dialog"]'), null);
  assertIncludes(root.textContent ?? "", UI_NL_NL.pwa.exportedBody);
  assertEquals(
    focusedInHarness()?.textContent.trim(),
    UI_NL_NL.pwa.refreshAction,
  );

  const verifiedRefresh = buttonWithText(root, UI_NL_NL.pwa.refreshAction);
  assert(verifiedRefresh, "De verversknop ontbreekt na de download");
  await clickIn(verifiedRefresh);

  assertEquals(calls.applied, 1);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("een mislukte export in de bevestiging ververst niet", async () => {
  const { calls, root } = renderNotice({
    exportServices: failingExportServices(),
  });

  const refresh = buttonWithText(root, UI_NL_NL.pwa.refreshAction);
  assert(refresh, "De verversknop ontbreekt");
  await clickIn(refresh);

  const dialog = must(
    root.querySelector('[role="dialog"]'),
    "bevestigingsdialoog",
  );
  const saveAndRefresh = buttonWithText(dialog, UI_NL_NL.pwa.confirmSaveLabel);
  assert(saveAndRefresh, "De dialoog heeft geen opslaan-en-verversen-knop");
  await clickIn(saveAndRefresh);

  assertEquals(calls.applied, 0);
  const openDialog = must(
    root.querySelector('[role="dialog"]'),
    "open bevestigingsdialoog",
  );
  assertIncludes(openDialog.textContent, "Opslaan mislukt");
});

Deno.test("een geannuleerde export in de bevestiging geeft neutrale feedback", async () => {
  const { calls, root } = renderNotice({
    exportServices: cancelledExportServices(),
  });

  const refresh = buttonWithText(root, UI_NL_NL.pwa.refreshAction);
  assert(refresh, "De verversknop ontbreekt");
  await clickIn(refresh);

  const dialog = must(
    root.querySelector('[role="dialog"]'),
    "bevestigingsdialoog",
  );
  const saveAndRefresh = buttonWithText(dialog, UI_NL_NL.pwa.confirmSaveLabel);
  assert(saveAndRefresh, "De dialoog heeft geen opslaan-en-verversen-knop");
  await clickIn(saveAndRefresh);

  assertEquals(calls.applied, 0);
  const openDialog = must(
    root.querySelector('[role="dialog"]'),
    "open bevestigingsdialoog",
  );
  assertIncludes(
    openDialog.textContent,
    UI_NL_NL.finish.exportCancelledText,
  );
});
