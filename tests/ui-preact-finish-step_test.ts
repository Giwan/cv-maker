import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import { CHECK_ICON_PATH } from "../src/constants/icons.ts";
import { QID } from "../src/constants/qids.ts";
import {
  clickIn,
  createPreactDocument,
  disabledOf,
  flushEffects,
  renderInto,
  rootOf,
  stubPdfExportRun,
} from "./preact-harness.ts";
import { errorText } from "../src/locales.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { UiLocaleContext } from "../src/ui-preact/locale-context.ts";
import { FinishStep } from "../src/ui-preact/finish-step.tsx";
import type {
  ObjectUrls,
  PdfRenderPort,
  PhotoPort,
} from "../src/types/application.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { ExportServices, PdfExportRun } from "../src/types/ui/export.ts";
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
    answers: { "basics.name": "Giwan Persaud" },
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
    exportRun?: PdfExportRun;
    finish?: {
      clearStoredConcept: () => Promise<void>;
      onFinished: () => void;
    };
    pageCount?: number;
    withPhoto?: boolean;
    photoPort?: PhotoPort;
    renderPort?: PdfRenderPort;
    onBack?: () => void;
  } = {},
) {
  const preview = previewHarness(overrides.pageCount ?? 1);
  const base = conceptFixture();
  const concept = overrides.withPhoto
    ? { ...base, answers: { ...base.answers, [QID.photo]: "photo.jpg" } }
    : base;
  return renderInto(
    doc,
    h(UiLocaleContext.Provider, {
      value: localeValue(),
      children: h(FinishStep, {
        concept,
        preview: {
          port: overrides.renderPort ?? preview.port,
          urls: preview.urls,
        },
        exportServices: overrides.exportServices ?? exportServicesFixture(),
        exportRun: overrides.exportRun ?? stubPdfExportRun(),
        finish: overrides.finish,
        photoPort: overrides.photoPort,
        stepCount: 7,
        onBack: overrides.onBack ?? (() => {}),
      }),
    }),
  );
}

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  );
  if (!found) throw new Error(`knop '${text}' ontbreekt in de testfixture`);
  return found;
}

function photoPortReturning(
  read: (file: string) => Promise<Uint8Array | null>,
): PhotoPort {
  return {
    save: () => Promise.reject(new Error("not used in this test")),
    remove: () => Promise.resolve(),
    read,
  };
}

Deno.test("finish step: renders header with the title and no subtitle", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.title),
    "header must show the finish title",
  );
  assert(
    !html.includes("screen-subtitle"),
    "header must not show a subtitle",
  );
});

Deno.test("finish step: renders preview chrome with filename, page count and download button", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes("finish-preview__chrome"),
    "preview must show the chrome bar",
  );
  assert(
    html.includes("finish-preview__filename"),
    "preview must show the filename",
  );
  assert(
    html.includes("CV-Giwan-Persaud.pdf"),
    "preview must show the derived filename",
  );
  assert(
    html.includes(UI_EN_GB.finish.previewPageLabel(1, 1)),
    "preview must show the page count",
  );
  assert(
    html.includes("finish-preview__download"),
    "preview must show the download button",
  );
  assert(
    html.includes("finish-preview__frame"),
    "preview area must include the PDF iframe",
  );
});

Deno.test("finish step: does not render an export card in the sidebar", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    !html.includes(UI_EN_GB.preview.exportLabel),
    "sidebar must not show a save as PDF button (moved to topbar)",
  );
  assert(
    !html.includes("finish-card__actions"),
    "sidebar must not show export card actions",
  );
});

Deno.test("finish step: renders resume check card with completion status and no edit link", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  const root = rootOf(doc);
  const html = root.innerHTML;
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

  const items = Array.from(root.querySelectorAll(".finish-check-list__item"));
  assertEquals(items.length, 2, "sidebar must show two check rows");
  for (const item of items) {
    assertEquals(
      item.querySelector("path")?.getAttribute("d"),
      CHECK_ICON_PATH,
      "check rows must use the circle-check icon",
    );
  }
});

Deno.test("finish step: renders privacy card with clear details action", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, {
    exportServices: exportServicesFixture(true, true),
    finish: {
      clearStoredConcept: () => Promise.resolve(),
      onFinished: () => {},
    },
  });
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.privacyTitle.replace(/&/g, "&amp;")),
    "sidebar must show the privacy card title",
  );
  assert(
    html.includes(UI_EN_GB.finish.privacyDescription),
    "an enabled card must show the privacy card description",
  );
  assert(
    !html.includes(UI_EN_GB.finish.exportRequiredHint),
    "an enabled card must not show the export hint",
  );
  assert(
    html.includes(UI_EN_GB.finish.finishAndClearLabel),
    "sidebar must show the clear details button",
  );
});

Deno.test("finish step: clear details button is disabled until PDF is exported", async () => {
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
  const clearButton = Array.from(buttons).find((button) =>
    button.textContent.includes(UI_EN_GB.finish.finishAndClearLabel)
  );
  if (clearButton == null) {
    throw new Error(
      "clear details button must exist when finish services are provided",
    );
  }
  assertEquals(
    disabledOf(clearButton),
    true,
    "clear details button must be disabled before export",
  );

  const html = root.innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.exportRequiredHint),
    "a blocked card must show the export hint as its body",
  );
  assert(
    !html.includes(UI_EN_GB.finish.privacyDescription),
    "a blocked card must not show the description",
  );
});

Deno.test("finish step: a stale export shows the stale hint as the card body", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, {
    exportServices: exportServicesFixture(false, true),
    finish: {
      clearStoredConcept: () => Promise.resolve(),
      onFinished: () => {},
    },
  });
  await flushEffects();

  const html = rootOf(doc).innerHTML;
  assert(
    html.includes(UI_EN_GB.finish.exportStaleHint),
    "a stale card must show the stale hint as its body",
  );
  assert(
    !html.includes(UI_EN_GB.finish.privacyDescription),
    "a stale card must not show the description",
  );
});

Deno.test("finish step: clear details button is enabled after current export", async () => {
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
  const clearButton = Array.from(buttons).find((button) =>
    button.textContent.includes(UI_EN_GB.finish.finishAndClearLabel)
  );
  if (clearButton == null) {
    throw new Error(
      "clear details button must exist when finish services are provided",
    );
  }
  assertEquals(
    disabledOf(clearButton),
    false,
    "clear details button must be enabled after current export",
  );
});

Deno.test("finish step: shows the loading text while the PDF renders", async () => {
  const doc = createPreactDocument();
  const pendingPort: PdfRenderPort = {
    render: () => new Promise(() => {}),
  };
  renderFinishStep(doc, { renderPort: pendingPort });
  await flushEffects();

  assert(
    rootOf(doc).textContent.includes(UI_EN_GB.preview.loadingText),
    "a pending render must show the loading text",
  );
});

Deno.test("finish step: shows the error and goes back when rendering fails", async () => {
  const doc = createPreactDocument();
  const cause = new Error("boom");
  const failingPort: PdfRenderPort = {
    render: () => Promise.reject(cause),
  };
  let backed = false;
  renderFinishStep(doc, {
    renderPort: failingPort,
    onBack: () => {
      backed = true;
    },
  });
  await flushEffects();

  const root = rootOf(doc);
  const expected = UI_EN_GB.preview.errorText(errorText(cause, UI_EN_GB));
  assert(
    root.textContent.includes(expected),
    "a failed render must show the error text",
  );
  await clickIn(buttonWithText(root, UI_EN_GB.preview.errorBackLabel));
  assertEquals(backed, true, "the back button must call onBack");
});

Deno.test("finish step: warns when the photo file is missing", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, {
    withPhoto: true,
    photoPort: photoPortReturning(() => Promise.resolve(null)),
  });
  await flushEffects();

  assert(
    rootOf(doc).textContent.includes(UI_EN_GB.preview.photoMissingNotice),
    "a missing photo file must show the notice",
  );
});

Deno.test("finish step: warns when reading the photo file fails", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, {
    withPhoto: true,
    photoPort: photoPortReturning(() => Promise.reject(new Error("gone"))),
  });
  await flushEffects();

  assert(
    rootOf(doc).textContent.includes(UI_EN_GB.preview.photoMissingNotice),
    "an unreadable photo file must show the notice",
  );
});

Deno.test("finish step: shows no photo notice when the photo reads successfully", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, {
    withPhoto: true,
    photoPort: photoPortReturning(() =>
      Promise.resolve(new Uint8Array([1, 2, 3]))
    ),
  });
  await flushEffects();

  assert(
    !rootOf(doc).textContent.includes(UI_EN_GB.preview.photoMissingNotice),
    "a readable photo file must not show the notice",
  );
});

Deno.test("finish step: omits the one-page check for a multi-page PDF", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc, { pageCount: 2 });
  await flushEffects();

  const root = rootOf(doc);
  assertEquals(
    root.querySelectorAll(".finish-check-list__item").length,
    1,
    "a multi-page PDF must show only the sections check row",
  );
  assert(
    !root.textContent.includes(UI_EN_GB.finish.formattedOnePage),
    "a multi-page PDF must not show the one-page status",
  );
  assert(
    root.textContent.includes(UI_EN_GB.finish.previewPageLabel(1, 2)),
    "the chrome must show the actual page count",
  );
});

Deno.test("finish step: cancel closes the confirm dialog without clearing", async () => {
  const doc = createPreactDocument();
  let cleared = false;
  renderFinishStep(doc, {
    exportServices: exportServicesFixture(true, true),
    finish: {
      clearStoredConcept: () => {
        cleared = true;
        return Promise.resolve();
      },
      onFinished: () => {},
    },
  });
  await flushEffects();

  const root = rootOf(doc);
  await clickIn(buttonWithText(root, UI_EN_GB.finish.finishAndClearLabel));
  assert(
    root.querySelector("dialog") != null,
    "the clear action must open the confirm dialog",
  );
  await clickIn(buttonWithText(root, UI_EN_GB.finish.cancelLabel));
  assertEquals(
    root.querySelector("dialog"),
    null,
    "cancel must close the dialog",
  );
  assertEquals(cleared, false, "cancel must not clear the stored concept");
});

Deno.test("finish step: confirming clears the stored concept and finishes", async () => {
  const doc = createPreactDocument();
  let cleared = false;
  let finished = false;
  renderFinishStep(doc, {
    exportServices: exportServicesFixture(true, true),
    finish: {
      clearStoredConcept: () => {
        cleared = true;
        return Promise.resolve();
      },
      onFinished: () => {
        finished = true;
      },
    },
  });
  await flushEffects();

  const root = rootOf(doc);
  await clickIn(buttonWithText(root, UI_EN_GB.finish.finishAndClearLabel));
  await clickIn(buttonWithText(root, UI_EN_GB.finish.confirmLabel));
  assertEquals(cleared, true, "confirm must clear the stored concept");
  assertEquals(finished, true, "confirm must call onFinished");
  assertEquals(
    root.querySelector("dialog"),
    null,
    "confirm must close the dialog",
  );
});

Deno.test("finish step: a failed clear shows the error and closes the dialog", async () => {
  const doc = createPreactDocument();
  const cause = new Error("boom");
  let finished = false;
  renderFinishStep(doc, {
    exportServices: exportServicesFixture(true, true),
    finish: {
      clearStoredConcept: () => Promise.reject(cause),
      onFinished: () => {
        finished = true;
      },
    },
  });
  await flushEffects();

  const root = rootOf(doc);
  await clickIn(buttonWithText(root, UI_EN_GB.finish.finishAndClearLabel));
  await clickIn(buttonWithText(root, UI_EN_GB.finish.confirmLabel));
  const expected = UI_EN_GB.finish.failedText(errorText(cause, UI_EN_GB));
  assert(
    root.textContent.includes(expected),
    "a failed clear must show the failure text",
  );
  assertEquals(finished, false, "a failed clear must not call onFinished");
  assertEquals(
    root.querySelector("dialog"),
    null,
    "a failed clear must close the dialog",
  );
});

Deno.test("finish step: the chrome download button starts the export", async () => {
  const doc = createPreactDocument();
  let started = false;
  const exportRun: PdfExportRun = {
    ...stubPdfExportRun(),
    startExport: () => {
      started = true;
      return Promise.resolve(null);
    },
  };
  renderFinishStep(doc, { exportRun });
  await flushEffects();

  await clickIn(rootOf(doc).querySelector(".finish-preview__download"));
  assertEquals(started, true, "the download button must start the export");
});

Deno.test("finish step: the chrome download button is disabled while busy", async () => {
  const doc = createPreactDocument();
  const exportRun: PdfExportRun = { ...stubPdfExportRun(), busy: true };
  renderFinishStep(doc, { exportRun });
  await flushEffects();

  const download = rootOf(doc).querySelector(".finish-preview__download");
  if (!download) throw new Error("downloadknop ontbreekt in de testfixture");
  assertEquals(
    disabledOf(download),
    true,
    "the download button must be disabled while an export runs",
  );
});

Deno.test("finish step: shows the export status and saved hint inside the sidebar", async () => {
  const doc = createPreactDocument();
  const status = "PDF saved to /tmp/CV-Giwan.pdf";
  const exportRun: PdfExportRun = {
    ...stubPdfExportRun(),
    status,
    succeeded: true,
  };
  renderFinishStep(doc, { exportRun });
  await flushEffects();

  const feedback = rootOf(doc).querySelector(
    ".finish-sidebar .export-feedback",
  );
  if (!feedback) {
    throw new Error("export feedback ontbreekt in de testfixture");
  }
  assert(
    feedback.querySelector('[role="status"]') !== null,
    "the export status must expose a status role",
  );
  assert(
    feedback.textContent.includes(status),
    "the sidebar must show the export status text",
  );
  assert(
    feedback.textContent.includes(UI_EN_GB.finish.checkBeforeFinishHint),
    "a successful export must show the check-before-finish hint",
  );
});

Deno.test("finish step: a successful export renders the green saved banner", async () => {
  const doc = createPreactDocument();
  const status = "Saved: /tmp/CV-Giwan.pdf";
  const exportRun: PdfExportRun = {
    ...stubPdfExportRun(),
    status,
    succeeded: true,
  };
  renderFinishStep(doc, { exportRun });
  await flushEffects();

  const banner = rootOf(doc).querySelector(
    ".finish-sidebar .export-feedback__saved",
  );
  if (!banner) {
    throw new Error("het opgeslagen-banner ontbreekt in de testfixture");
  }
  assertEquals(
    banner.getAttribute("role"),
    "status",
    "the saved banner must expose a status role",
  );
  assert(
    banner.textContent.includes(status),
    "the banner must show the export status text",
  );
  assert(
    banner.querySelector("svg path") !== null,
    "the banner must show the check icon",
  );
});

Deno.test("finish step: a cancelled export stays a plain status, not the banner", async () => {
  const doc = createPreactDocument();
  const status = "Saving cancelled. No file was saved.";
  const exportRun: PdfExportRun = { ...stubPdfExportRun(), status };
  renderFinishStep(doc, { exportRun });
  await flushEffects();

  assertEquals(
    rootOf(doc).querySelector(".export-feedback__saved"),
    null,
    "a cancelled export must not render the saved banner",
  );
  assert(
    rootOf(doc).querySelector(".preview-feedback") !== null,
    "a cancelled export must still show its status text",
  );
});

Deno.test("finish step: shows the export error as an alert inside the sidebar", async () => {
  const doc = createPreactDocument();
  const error = "Saving failed: disk full";
  const exportRun: PdfExportRun = { ...stubPdfExportRun(), error };
  renderFinishStep(doc, { exportRun });
  await flushEffects();

  const feedback = rootOf(doc).querySelector(
    ".finish-sidebar .export-feedback",
  );
  if (!feedback) {
    throw new Error("export feedback ontbreekt in de testfixture");
  }
  const alert = feedback.querySelector('[role="alert"]');
  if (!alert) {
    throw new Error("de exportfout mist role=alert in de testfixture");
  }
  assert(
    alert.textContent.includes(error),
    "the sidebar must show the export error text",
  );
});

Deno.test("finish step: hides export feedback until an export runs", async () => {
  const doc = createPreactDocument();
  renderFinishStep(doc);
  await flushEffects();

  assertEquals(
    rootOf(doc).querySelector(".export-feedback"),
    null,
    "no export feedback may render before an export runs",
  );
});
