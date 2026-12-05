import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import { FINISH_COPY } from "../src/constants/finish.ts";
import {
  PREVIEW_EXPORT_LABEL,
  PREVIEW_FINISH_LABEL,
  PREVIEW_PHOTO_MISSING_NOTICE,
} from "../src/constants/preview.ts";
import { QID } from "../src/constants/qids.ts";
import type {
  ObjectUrls,
  PdfRenderPort,
  PhotoPort,
} from "../src/types/application.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { ExportServices, FinishServices } from "../src/types/ui/export.ts";
import type { PreviewServices } from "../src/types/ui/preview.ts";
import { PreviewScreen } from "../src/ui-preact/preview-screen.tsx";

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

function conceptFixture(
  extraAnswers: Record<string, unknown> = {},
): ConceptFile {
  const now = "2026-02-03T04:05:06.000Z";
  return {
    schemaVersion: 1,
    questions: { id: "test", version: 1 },
    answers: { "basics.name": "Giwan", ...extraAnswers },
    ui: { lastStepId: "afronden" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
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
  exported: { kind: "ok" } | { kind: "download" } | { kind: "fail" } = {
    kind: "ok",
  },
) {
  const calls = {
    exports: [] as ConceptFile[],
    clears: 0,
    finished: 0,
  };
  const exportServices: ExportServices = {
    port: {
      exportPdf: (concept) => {
        calls.exports.push(concept);
        if (exported.kind === "fail") {
          return Promise.reject(new Error("schijf vol"));
        }
        if (exported.kind === "download") {
          return Promise.resolve({
            pageCount: 1,
            fileName: "CV - Giwan - 2026-02-03 0405.pdf",
          });
        }
        return Promise.resolve({ pageCount: 1, path: "/tmp/CV - Giwan.pdf" });
      },
    },
  };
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
  const concept = conceptFixture();
  const root = renderInto(
    doc,
    h(PreviewScreen as never, {
      concept,
      preview,
      exportServices,
      finish,
      onBack: () => {},
    }) as never,
  );
  return { root, calls, concept };
}

async function renderReady(): Promise<void> {
  await flushEffects();
}

Deno.test("export: clicking export renders the pdf through the port and shows the saved path", async () => {
  const { root, calls, concept } = exportHarness();
  await renderReady();
  await clickIn(buttonWithText(root, PREVIEW_EXPORT_LABEL));
  await flushEffects();
  assertEquals(calls.exports.length, 1);
  assertEquals(calls.exports[0], concept);
  const status = must(
    root.querySelector('[role="status"]:not(.notice)'),
    "exportstatus",
  );
  assertIncludes(status.textContent, "Opgeslagen: /tmp/CV - Giwan.pdf");
});

Deno.test("export: a browser download result says the download started instead of claiming a completed save", async () => {
  const { root } = exportHarness({ kind: "download" });
  await renderReady();
  await clickIn(buttonWithText(root, PREVIEW_EXPORT_LABEL));
  await flushEffects();
  const status = must(
    root.querySelector('[role="status"]:not(.notice)'),
    "exportstatus",
  );
  assertEquals(
    status.textContent,
    "Download gestart: CV - Giwan - 2026-02-03 0405.pdf",
  );
});

Deno.test("export: exporting never wipes the stored concept (export and finish are separate)", async () => {
  const { root, calls } = exportHarness();
  await renderReady();
  await clickIn(buttonWithText(root, PREVIEW_EXPORT_LABEL));
  await flushEffects();
  assertEquals(calls.exports.length, 1);
  assertEquals(calls.clears, 0);
  assertEquals(calls.finished, 0);
});

Deno.test("export: a failing export shows the honest failure and no success", async () => {
  const { root } = exportHarness({ kind: "fail" });
  await renderReady();
  await clickIn(buttonWithText(root, PREVIEW_EXPORT_LABEL));
  await flushEffects();
  const alert = must(root.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(alert.textContent, "Opslaan mislukt: schijf vol");
  assert(root.querySelector("p[role='status']") === null);
});

Deno.test("finish: clicking finish first asks explicit confirmation with the legacy shape", async () => {
  const { root, calls } = exportHarness();
  await renderReady();
  await clickIn(buttonWithText(root, PREVIEW_FINISH_LABEL));
  await flushEffects();
  const dialog = must(root.querySelector('[role="dialog"]'), "dialoog");
  assertEquals(dialog.getAttribute("aria-modal"), "true");
  assertIncludes(dialog.textContent, FINISH_COPY.confirmTitle);
  assertIncludes(dialog.textContent, FINISH_COPY.confirmMessage);
  must(buttonWithText(root, FINISH_COPY.confirmLabel), "bevestig-knop");
  must(buttonWithText(root, FINISH_COPY.cancelLabel), "annuleer-knop");
  assertEquals(calls.clears, 0);
});

Deno.test("finish: cancelling the confirmation wipes nothing", async () => {
  const { root, calls } = exportHarness();
  await renderReady();
  await clickIn(buttonWithText(root, PREVIEW_FINISH_LABEL));
  await flushEffects();
  await clickIn(buttonWithText(root, FINISH_COPY.cancelLabel));
  await flushEffects();
  assertEquals(calls.clears, 0);
  assertEquals(calls.finished, 0);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("finish: confirming wipes the stored concept and only then reports finished", async () => {
  const { root, calls } = exportHarness();
  await renderReady();
  await clickIn(buttonWithText(root, PREVIEW_FINISH_LABEL));
  await flushEffects();
  await clickIn(buttonWithText(root, FINISH_COPY.confirmLabel));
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
  const preview: PreviewServices = { port: tinyRenderPort(), urls: fakeUrls() };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(PreviewScreen as never, {
      concept: conceptFixture(),
      preview,
      finish,
      onBack: () => {},
    }) as never,
  );
  await renderReady();
  await clickIn(buttonWithText(root, PREVIEW_FINISH_LABEL));
  await flushEffects();
  await clickIn(buttonWithText(root, FINISH_COPY.confirmLabel));
  await flushEffects();
  assertEquals(calls.clears, 1);
  assertEquals(calls.finished, 0);
  const alert = must(root.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(alert.textContent, "Afronden mislukt: schijf vergrendeld");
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
    h(PreviewScreen as never, {
      concept,
      preview,
      photoPort,
      onBack: () => {},
    }) as never,
  );
  await flushEffects();
  assertIncludes(root.textContent, PREVIEW_PHOTO_MISSING_NOTICE);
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
    h(PreviewScreen as never, {
      concept,
      preview,
      photoPort,
      onBack: () => {},
    }) as never,
  );
  await flushEffects();
  assertEquals(root.textContent.includes(PREVIEW_PHOTO_MISSING_NOTICE), false);
});

Deno.test("preview: without export or finish services no export or finish buttons render", async () => {
  const preview: PreviewServices = { port: tinyRenderPort(), urls: fakeUrls() };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(PreviewScreen as never, {
      concept: conceptFixture(),
      preview,
      onBack: () => {},
    }) as never,
  );
  await renderReady();
  assertEquals(root.textContent.includes(PREVIEW_EXPORT_LABEL), false);
  assertEquals(root.textContent.includes(PREVIEW_FINISH_LABEL), false);
});
