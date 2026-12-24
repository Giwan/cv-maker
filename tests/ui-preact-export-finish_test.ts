import type { Element } from "deno-dom";
import { h, render } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  disabledOf,
  flushEffects,
  renderInto,
  rootOf,
} from "./preact-harness.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { QID } from "../src/constants/qids.ts";
import type {
  ObjectUrls,
  PdfRenderPort,
  PhotoPort,
} from "../src/types/application.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { ExportServices, FinishServices } from "../src/types/ui/export.ts";
import { createExportServices } from "../src/ui-preact/export-freshness.ts";
import type {
  PreviewScreenProps,
  PreviewServices,
} from "../src/types/ui/preview.ts";
import { PreviewScreen } from "../src/ui-preact/preview-screen.tsx";
import { usePdfExport } from "../src/ui-preact/use-pdf-export.ts";

function PreviewScreenWithExport(
  props: Omit<PreviewScreenProps, "exportRun">,
) {
  const exportRun = usePdfExport(props.concept, props.exportServices);
  return h(PreviewScreen as never, { ...props, exportRun } as never);
}

function fakeUrls(): ObjectUrls {
  let counter = 0;
  return {
    create: () => `blob:preview-${counter++}`,
    revoke: () => {},
  };
}

function tinyRenderPort(): PdfRenderPort {
  return {
    render: () =>
      Promise.resolve({
        bytes: new Uint8Array([37, 80, 68, 70]),
        pageCount: 1,
      }),
  };
}

let draftSerial = 0;

function freshCreatedAt(): string {
  draftSerial += 1;
  return new Date(Date.UTC(2026, 1, 3, 4, 5, draftSerial)).toISOString();
}

function conceptFixture(
  extraAnswers: Record<string, unknown> = {},
  createdAt: string = freshCreatedAt(),
): ConceptFile {
  return {
    schemaVersion: 1,
    questions: { id: "test", version: 1 },
    answers: { "basics.name": "Giwan", ...extraAnswers },
    ui: { lastStepId: "afronden" },
    meta: { createdAt, updatedAt: createdAt, appVersion: "test" },
  };
}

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

function exportHarness(
  exported: { kind: "ok" } | { kind: "written" } | { kind: "download" } | {
    kind: "fail";
  } | { kind: "cancel" } = { kind: "ok" },
  concept: ConceptFile = conceptFixture(),
) {
  const calls = {
    exports: [] as ConceptFile[],
    clears: 0,
    finished: 0,
  };
  const exportServices: ExportServices = createExportServices({
    writesBeforeReturning: false,
    exportPdf: (input) => {
      calls.exports.push(input);
      if (exported.kind === "fail") {
        return Promise.reject(new Error("schijf vol"));
      }
      if (exported.kind === "cancel") return Promise.resolve(null);
      if (exported.kind === "written") {
        return Promise.resolve({
          pageCount: 1,
          fileName: "CV - Giwan - 2026-02-03 0405.pdf",
          written: true,
        });
      }
      if (exported.kind === "download") {
        return Promise.resolve({
          pageCount: 1,
          fileName: "CV - Giwan - 2026-02-03 0405.pdf",
          written: false,
        });
      }
      return Promise.resolve({
        pageCount: 1,
        path: "/tmp/CV - Giwan.pdf",
        written: true,
      });
    },
  });
  const finish: FinishServices = {
    clearStoredConcept: () => {
      calls.clears += 1;
      return Promise.resolve();
    },
    onFinished: () => {
      calls.finished += 1;
    },
  };
  const preview: PreviewServices = { port: tinyRenderPort(), urls: fakeUrls() };
  const doc = createPreactDocument();
  const mount = (current: ConceptFile) =>
    renderInto(
      doc,
      h(PreviewScreenWithExport as never, {
        concept: current,
        preview,
        exportServices,
        finish,
        onBack: () => {},
      }) as never,
    );
  const root = mount(concept);
  return {
    root,
    calls,
    concept,
    doc,
    remount: (current: ConceptFile) => {
      render(null as never, rootOf(doc) as never);
      return mount(current);
    },
  };
}

async function renderReady(): Promise<void> {
  await flushEffects();
}

async function exportThroughUi(root: Element): Promise<void> {
  await clickIn(buttonWithText(root, UI_NL_NL.preview.exportLabel));
  await flushEffects();
}

Deno.test("export: clicking export renders the pdf through the port and shows the saved path", async () => {
  const { root, calls, concept } = exportHarness();
  await renderReady();
  await exportThroughUi(root);
  assertEquals(calls.exports.length, 1);
  assertEquals(calls.exports[0], concept);
  const status = must(
    root.querySelector('[role="status"]:not(.notice)'),
    "exportstatus",
  );
  assertIncludes(status.textContent, "Opgeslagen: /tmp/CV - Giwan.pdf");
});

Deno.test("export: a successful export guides the user to check the file before finishing", async () => {
  const { root } = exportHarness();
  await renderReady();
  await exportThroughUi(root);
  const status = must(
    root.querySelector('[role="status"]:not(.notice)'),
    "exportstatus",
  );
  assertIncludes(status.textContent, UI_NL_NL.finish.checkBeforeFinishHint);
});

Deno.test("export: a picker-written result honestly reports a completed save with the chosen name", async () => {
  const { root } = exportHarness({ kind: "written" });
  await renderReady();
  await exportThroughUi(root);
  const status = must(
    root.querySelector('[role="status"]:not(.notice)'),
    "exportstatus",
  );
  assertIncludes(
    status.textContent,
    "Opgeslagen: CV - Giwan - 2026-02-03 0405.pdf",
  );
});

Deno.test("export: a browser download result says the download started instead of claiming a completed save", async () => {
  const { root } = exportHarness({ kind: "download" });
  await renderReady();
  await exportThroughUi(root);
  const status = must(
    root.querySelector('[role="status"]:not(.notice)'),
    "exportstatus",
  );
  assertIncludes(
    status.textContent,
    "Download gestart: CV - Giwan - 2026-02-03 0405.pdf",
  );
});

Deno.test("export: a cancelled export reports neutrally without an error and without clearing anything", async () => {
  const { root, calls } = exportHarness({ kind: "cancel" });
  await renderReady();
  await exportThroughUi(root);
  const status = must(
    root.querySelector('[role="status"]:not(.notice)'),
    "exportstatus",
  );
  assertEquals(status.textContent, UI_NL_NL.finish.exportCancelledText);
  assertEquals(root.querySelector('[role="alert"]'), null);
  assertEquals(calls.clears, 0);
  assertEquals(calls.finished, 0);
});

Deno.test("export: exporting never wipes the stored concept (export and finish are separate)", async () => {
  const { root, calls } = exportHarness();
  await renderReady();
  await exportThroughUi(root);
  assertEquals(calls.exports.length, 1);
  assertEquals(calls.clears, 0);
  assertEquals(calls.finished, 0);
});

Deno.test("export: a failing export shows the honest failure and no success", async () => {
  const { root } = exportHarness({ kind: "fail" });
  await renderReady();
  await exportThroughUi(root);
  const alert = must(root.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(alert.textContent, "Opslaan mislukt: schijf vol");
  assertEquals(
    root.querySelector('[role="status"]:not(.notice)'),
    null,
  );
});

Deno.test("finish gating: before any export the finish action is disabled with a visible explanation", async () => {
  const { root } = exportHarness();
  await renderReady();
  const button = buttonWithText(root, UI_NL_NL.preview.finishLabel);
  assertEquals(disabledOf(button), true);
  assertIncludes(root.textContent, UI_NL_NL.finish.exportRequiredHint);
});

Deno.test("finish gating: a successful export enables the finish action and drops the explanation", async () => {
  const { root } = exportHarness();
  await renderReady();
  await exportThroughUi(root);
  const button = buttonWithText(root, UI_NL_NL.preview.finishLabel);
  assertEquals(disabledOf(button), false);
  assertEquals(
    root.textContent.includes(UI_NL_NL.finish.exportRequiredHint),
    false,
  );
});

Deno.test("finish gating: a download-started export also enables finishing because the confirmation remains the real gate", async () => {
  const { root } = exportHarness({ kind: "download" });
  await renderReady();
  await exportThroughUi(root);
  assertEquals(
    disabledOf(buttonWithText(root, UI_NL_NL.preview.finishLabel)),
    false,
  );
});

Deno.test("finish gating: a cancelled export never enables finishing", async () => {
  const { root } = exportHarness({ kind: "cancel" });
  await renderReady();
  await exportThroughUi(root);
  assertEquals(
    disabledOf(buttonWithText(root, UI_NL_NL.preview.finishLabel)),
    true,
  );
});

Deno.test("finish gating: a failed export never enables finishing", async () => {
  const { root } = exportHarness({ kind: "fail" });
  await renderReady();
  await exportThroughUi(root);
  assertEquals(
    disabledOf(buttonWithText(root, UI_NL_NL.preview.finishLabel)),
    true,
  );
});

Deno.test("finish gating: unchanged content keeps the export fresh across a remount", async () => {
  const harness = exportHarness();
  await renderReady();
  await exportThroughUi(harness.root);
  const remounted = harness.remount(harness.concept);
  await renderReady();
  assertEquals(
    disabledOf(buttonWithText(remounted, UI_NL_NL.preview.finishLabel)),
    false,
  );
});

Deno.test("finish gating: changed content after the export is stale and gates finishing again with the stale explanation", async () => {
  const harness = exportHarness();
  await renderReady();
  await exportThroughUi(harness.root);
  const changed: ConceptFile = {
    ...harness.concept,
    answers: { ...harness.concept.answers, "basics.name": "Aangepast" },
  };
  const remounted = harness.remount(changed);
  await renderReady();
  assertEquals(
    disabledOf(buttonWithText(remounted, UI_NL_NL.preview.finishLabel)),
    true,
  );
  assertIncludes(remounted.textContent, UI_NL_NL.finish.exportStaleHint);
  assertEquals(
    remounted.textContent.includes(UI_NL_NL.finish.exportRequiredHint),
    false,
  );
});

Deno.test("finish gating: re-exporting the changed content enables finishing again", async () => {
  const harness = exportHarness();
  await renderReady();
  await exportThroughUi(harness.root);
  const changed: ConceptFile = {
    ...harness.concept,
    answers: { ...harness.concept.answers, "basics.name": "Aangepast" },
  };
  const remounted = harness.remount(changed);
  await renderReady();
  await exportThroughUi(remounted);
  assertEquals(
    disabledOf(buttonWithText(remounted, UI_NL_NL.preview.finishLabel)),
    false,
  );
});

Deno.test("finish gating: an export for another draft never enables finishing this one", async () => {
  const first = exportHarness();
  await renderReady();
  await exportThroughUi(first.root);
  const second = exportHarness();
  await renderReady();
  assertEquals(
    disabledOf(buttonWithText(second.root, UI_NL_NL.preview.finishLabel)),
    true,
  );
});

Deno.test("finish: clicking finish first asks explicit confirmation with the legacy shape", async () => {
  const { root, calls } = exportHarness();
  await renderReady();
  await exportThroughUi(root);
  await clickIn(buttonWithText(root, UI_NL_NL.preview.finishLabel));
  await flushEffects();
  const dialog = must(root.querySelector('[role="dialog"]'), "dialoog");
  assertEquals(dialog.getAttribute("aria-modal"), "true");
  assertIncludes(dialog.textContent, UI_NL_NL.finish.confirmTitle);
  assertIncludes(dialog.textContent, UI_NL_NL.finish.confirmMessage);
  must(buttonWithText(root, UI_NL_NL.finish.confirmLabel), "bevestig-knop");
  must(buttonWithText(root, UI_NL_NL.finish.cancelLabel), "annuleer-knop");
  assertEquals(calls.clears, 0);
});

Deno.test("finish: cancelling the confirmation wipes nothing", async () => {
  const { root, calls } = exportHarness();
  await renderReady();
  await exportThroughUi(root);
  await clickIn(buttonWithText(root, UI_NL_NL.preview.finishLabel));
  await flushEffects();
  await clickIn(buttonWithText(root, UI_NL_NL.finish.cancelLabel));
  await flushEffects();
  assertEquals(calls.clears, 0);
  assertEquals(calls.finished, 0);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("finish: confirming wipes the stored concept and only then reports finished", async () => {
  const { root, calls } = exportHarness();
  await renderReady();
  await exportThroughUi(root);
  await clickIn(buttonWithText(root, UI_NL_NL.preview.finishLabel));
  await flushEffects();
  await clickIn(buttonWithText(root, UI_NL_NL.finish.confirmLabel));
  await flushEffects();
  assertEquals(calls.clears, 1);
  assertEquals(calls.finished, 1);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("finish: a failing wipe reports the error and never claims finishing", async () => {
  const calls = { clears: 0, finished: 0 };
  const finish: FinishServices = {
    clearStoredConcept: () => {
      calls.clears += 1;
      return Promise.reject(new Error("schijf vergrendeld"));
    },
    onFinished: () => {
      calls.finished += 1;
    },
  };
  const exportServices: ExportServices = createExportServices({
    writesBeforeReturning: true,
    exportPdf: () =>
      Promise.resolve({ pageCount: 1, path: "/tmp/cv.pdf", written: true }),
  });
  const preview: PreviewServices = { port: tinyRenderPort(), urls: fakeUrls() };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(PreviewScreenWithExport as never, {
      concept: conceptFixture(),
      preview,
      exportServices,
      finish,
      onBack: () => {},
    }) as never,
  );
  await renderReady();
  await exportThroughUi(root);
  await clickIn(buttonWithText(root, UI_NL_NL.preview.finishLabel));
  await flushEffects();
  await clickIn(buttonWithText(root, UI_NL_NL.finish.confirmLabel));
  await flushEffects();
  assertEquals(calls.clears, 1);
  assertEquals(calls.finished, 0);
  const alert = must(root.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(alert.textContent, "Afronden mislukt: schijf vergrendeld");
});

Deno.test("finish: without export services the finish action stays available as the only way out", async () => {
  const preview: PreviewServices = { port: tinyRenderPort(), urls: fakeUrls() };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(PreviewScreenWithExport as never, {
      concept: conceptFixture(),
      preview,
      finish: {
        clearStoredConcept: () => Promise.resolve(),
        onFinished: () => {},
      },
      onBack: () => {},
    }) as never,
  );
  await renderReady();
  assertEquals(
    disabledOf(buttonWithText(root, UI_NL_NL.preview.finishLabel)),
    false,
  );
});

Deno.test("preview: a missing stored photo file surfaces an honest notice instead of staying silent", async () => {
  const photoPort: PhotoPort = {
    save: () => Promise.reject(new Error("niet gebruikt")),
    remove: () => Promise.resolve(),
    read: () => Promise.resolve(null),
  };
  const preview: PreviewServices = { port: tinyRenderPort(), urls: fakeUrls() };
  const doc = createPreactDocument();
  const concept = conceptFixture({
    [QID.photo]: { file: "foto-verdwenen.png", mime: "image/png" },
  });
  const root = renderInto(
    doc,
    h(PreviewScreenWithExport as never, {
      concept,
      preview,
      photoPort,
      onBack: () => {},
    }) as never,
  );
  await flushEffects();
  assertIncludes(root.textContent, UI_NL_NL.preview.photoMissingNotice);
});

Deno.test("preview: a readable stored photo shows no missing-photo notice", async () => {
  const photoPort: PhotoPort = {
    save: () => Promise.reject(new Error("niet gebruikt")),
    remove: () => Promise.resolve(),
    read: () => Promise.resolve(new Uint8Array([1])),
  };
  const preview: PreviewServices = { port: tinyRenderPort(), urls: fakeUrls() };
  const doc = createPreactDocument();
  const concept = conceptFixture({
    [QID.photo]: { file: "foto-bestaat.png", mime: "image/png" },
  });
  const root = renderInto(
    doc,
    h(PreviewScreenWithExport as never, {
      concept,
      preview,
      photoPort,
      onBack: () => {},
    }) as never,
  );
  await flushEffects();
  assertEquals(
    root.textContent.includes(UI_NL_NL.preview.photoMissingNotice),
    false,
  );
});

Deno.test("preview: without export or finish services no export or finish buttons render", async () => {
  const preview: PreviewServices = { port: tinyRenderPort(), urls: fakeUrls() };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(PreviewScreenWithExport as never, {
      concept: conceptFixture(),
      preview,
      onBack: () => {},
    }) as never,
  );
  await renderReady();
  assertEquals(root.textContent.includes(UI_NL_NL.preview.exportLabel), false);
  assertEquals(root.textContent.includes(UI_NL_NL.preview.finishLabel), false);
});

Deno.test("preview layout: the primary actions sit in a sticky bar above the preview iframe", async () => {
  const { root } = exportHarness();
  await renderReady();
  const bar = must(root.querySelector(".preview-actions"), "actiebalk");
  const frame = must(root.querySelector("iframe.preview-frame"), "frame");
  const barButtons = [...bar.querySelectorAll("button")].map((button) =>
    button.textContent.trim()
  );
  assert(barButtons.includes("Inhoud aanpassen"));
  assert(barButtons.includes(UI_NL_NL.preview.exportLabel));
  assert(barButtons.includes(UI_NL_NL.preview.finishLabel));
  const order = [...root.querySelectorAll(".preview-actions, iframe")];
  assert(order[0] === bar);
  assert(order[1] === frame);
});
