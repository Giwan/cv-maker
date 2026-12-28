import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  disabledOf,
  flushEffects,
  renderInto,
  rootOf,
  stubPdfExportRun,
} from "./preact-harness.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { UiLocaleContext } from "../src/ui-preact/locale-context.ts";
import { FinishStep } from "../src/ui-preact/finish-step.tsx";
import type { ObjectUrls, PdfRenderPort } from "../src/types/application.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { ExportServices } from "../src/types/ui/export.ts";
import type { UiLocale } from "../src/types/ui/locale.ts";

function fakeUrls() {
  const created: string[] = [];
  const revoked: string[] = [];
  const urls: ObjectUrls = {
    create: (bytes, mime) => {
      const url = `blob:finish-${created.length}-${mime}-${bytes.byteLength}`;
      created.push(url);
      return url;
    },
    revoke: (url) => {
      revoked.push(url);
    },
  };
  return { created, revoked, urls };
}

function conceptFixture(): ConceptFile {
  const now = new Date("2026-02-03T04:05:06.000Z").toISOString();
  return {
    schemaVersion: 1,
    questions: { id: "test", version: 1 },
    answers: { "basics.name": "Giwan" },
    ui: { lastStepId: "afronden" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
  };
}

function previewHarness(pageCount = 1) {
  const port: PdfRenderPort = {
    render: () =>
      Promise.resolve({ bytes: new Uint8Array([1, 2, 3]), pageCount }),
  };
  const urlHarness = fakeUrls();
  return { port, urls: urlHarness.urls, created: urlHarness.created };
}

function exportServicesFixture(
  hasCurrent = false,
  hasAny = false,
): ExportServices {
  return {
    port: {
      writesBeforeReturning: false,
      exportPdf: () => Promise.resolve(null),
    },
    hasExportForDraft: () => hasAny,
    hasCurrentExportForDraft: () => hasCurrent,
    hasUnexportedAnswers: () => !hasCurrent,
  };
}

function localeValue(): UiLocale {
  return {
    locale: "en-GB",
    strings: UI_EN_GB,
    setLocale: () => {},
  };
}

function renderFinishStep(
  doc: ReturnType<typeof createPreactDocument>,
  overrides: {
    exportServices?: ExportServices;
    finish?: {
      clearStoredConcept: () => Promise<void>;
      onFinished: () => void;
    };
    pageCount?: number;
  } = {},
) {
  const preview = previewHarness(overrides.pageCount ?? 1);
  return renderInto(
    doc,
    h(UiLocaleContext.Provider, {
      value: localeValue(),
      children: h(FinishStep, {
        concept: conceptFixture(),
        preview: { port: preview.port, urls: preview.urls },
        exportServices: overrides.exportServices ?? exportServicesFixture(),
        exportRun: stubPdfExportRun(),
        finish: overrides.finish,
        stepCount: 7,
        onBack: () => {},
        onEditDetails: () => {},
      }),
    }),
  );
}

Deno.test("finish step: renders header with title and subtitle", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.title),
    "header must show the finish title",
  );
  assert(
    html.includes(UI_EN_GB.finish.subtitle),
    "header must show the finish subtitle",
  );
});

Deno.test("finish step: renders preview area with final resume label, A4 badge and iframe", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.finalResumeLabel),
    "preview area must show the final resume label",
  );
  assert(
    html.includes(UI_EN_GB.preview.railSizeLabel),
    "preview area must show the A4 badge",
  );
  assert(
    html.includes(UI_EN_GB.finish.fitsOnePage),
    "preview area must show the fits-one-page indicator",
  );
  assert(
    html.includes("finish-preview__frame"),
    "preview area must include the PDF iframe",
  );
});

Deno.test("finish step: renders export card with save and print actions", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.exportTitle),
    "sidebar must show the export card title",
  );
  assert(
    html.includes(UI_EN_GB.finish.exportDescription),
    "sidebar must show the export card description",
  );
  assert(
    html.includes(UI_EN_GB.preview.exportLabel),
    "sidebar must show the save as PDF button",
  );
  assert(
    html.includes(UI_EN_GB.finish.printLabel),
    "sidebar must show the print button",
  );
});

Deno.test("finish step: renders resume check card with completion status", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.resumeCheckTitle),
    "sidebar must show the resume check card title",
  );
  assert(
    html.includes(UI_EN_GB.finish.allSectionsCompleted(6)),
    "sidebar must show the sections completed status",
  );
  assert(
    html.includes(UI_EN_GB.finish.formattedOnePage),
    "sidebar must show the formatted one page status",
  );
  assert(
    html.includes(UI_EN_GB.finish.editDetailsLabel),
    "sidebar must show the edit details link",
  );
});

Deno.test("finish step: renders privacy card with finish action", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, {
    finish: {
      clearStoredConcept: () => Promise.resolve(),
      onFinished: () => {},
    },
  });
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.privacyTitle),
    "sidebar must show the privacy card title",
  );
  assert(
    html.includes(UI_EN_GB.finish.privacyDescription),
    "sidebar must show the privacy card description",
  );
  assert(
    html.includes(UI_EN_GB.finish.finishAndClearLabel),
    "sidebar must show the finish and clear button",
  );
});

Deno.test("finish step: finish button is disabled until PDF is exported", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, {
    exportServices: exportServicesFixture(false, false),
    finish: {
      clearStoredConcept: () => Promise.resolve(),
      onFinished: () => {},
    },
  });
  await flushEffects();

  const root = rootOf(doc);
  const buttons = root.querySelectorAll("button");
  const finishButton = Array.from(buttons).find((button) =>
    button.textContent.includes(UI_EN_GB.finish.finishAndClearLabel)
  );
  if (finishButton == null) {
    throw new Error(
      "finish button must exist when finish services are provided",
    );
  }
  assertEquals(
    disabledOf(finishButton),
    true,
    "finish button must be disabled before export",
  );
});

Deno.test("finish step: finish button is enabled after current export", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, {
    exportServices: exportServicesFixture(true, true),
    finish: {
      clearStoredConcept: () => Promise.resolve(),
      onFinished: () => {},
    },
  });
  await flushEffects();

  const root = rootOf(doc);
  const buttons = root.querySelectorAll("button");
  const finishButton = Array.from(buttons).find((button) =>
    button.textContent.includes(UI_EN_GB.finish.finishAndClearLabel)
  );
  if (finishButton == null) {
    throw new Error(
      "finish button must exist when finish services are provided",
    );
  }
  assertEquals(
    disabledOf(finishButton),
    false,
    "finish button must be enabled after current export",
  );
});
