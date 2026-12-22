import { Element } from "deno-dom";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  errorMessage,
  fixtureConceptWithoutPhoto,
  fixtureRenderView,
  pdfWithConcept,
  pngPhoto,
  TINY_PNG,
} from "./char-pdf-fixtures.ts";
import { createPreactDocument } from "./preact-harness.ts";
import { importPdfDraft } from "../src/application/pdf-import.ts";
import {
  MAX_PHOTO_BYTES,
  MIME_PDF,
  MIME_PNG,
  PHOTO_EXTENSION,
} from "../src/constants/media.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { QID } from "../src/constants/qids.ts";
import { photoFileName } from "../src/media.ts";
import { timestamp } from "../src/naming.ts";
import { extractPhoto, loadCvPdf } from "../src/pdf/data.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { createBrowserDownloadDestination } from "../src/runtime/browser/browser-export-port.ts";
import { createBrowserRenderPort } from "../src/runtime/browser/browser-render-port.ts";
import { createMemoryPhotoPort } from "../src/runtime/browser/memory-photo-port.ts";
import { conceptPhotoInput } from "../src/runtime/browser/concept-photo-input.ts";
import { detectRuntime } from "../src/runtime/detect-runtime.ts";
import { createWizardRuntimeServices } from "../src/ui-preact/wizard-services.ts";
import type { Clock } from "../src/types/clock.ts";
import type { ObjectUrls, TimeoutScheduler } from "../src/types/application.ts";
import type { ConceptFile } from "../src/types/session.ts";

const FIXED_MOMENT = new Date("2026-02-03T04:05:06.000Z");

const fixedClock: Clock = {
  now: () => new Date(FIXED_MOMENT.getTime()),
};

function must<T>(value: T | null, what: string): T {
  if (!value) throw new Error(`${what} ontbreekt in de testfixture`);
  return value;
}

function pngAttachmentName(): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${PHOTO_EXTENSION[MIME_PNG]}`;
}

function conceptWithPhoto(file: string, mime: string): ConceptFile {
  const concept = fixtureConceptWithoutPhoto();
  concept.answers[QID.photo] = { file, mime };
  return concept;
}

function expectedExportName(): string {
  return `CV - Ada Example - ${timestamp(FIXED_MOMENT)}.pdf`;
}

Deno.test("memory photo port: save, read and remove round-trip photo bytes", async () => {
  const port = createMemoryPhotoPort(fixedClock);
  const input = pngPhoto();
  const saved = await port.save(input);
  const replacement = await port.save(input);

  assert(saved.file.startsWith("foto-"));
  assert(saved.file.endsWith(".png"));
  assert(saved.file !== replacement.file);
  assertEquals(saved.mime, MIME_PNG);
  assertEquals([...(await port.read(saved.file) ?? [])], [...TINY_PNG]);

  await port.remove(saved.file);
  assertEquals(await port.read(saved.file), null);
  assertEquals([...(await port.read(replacement.file) ?? [])], [...TINY_PNG]);
});

Deno.test("browser photo input: stored answer metadata wins over a legacy extension", async () => {
  const port = createMemoryPhotoPort(fixedClock);
  const file = "legacy-photo.jpg";
  port.seed(file, { bytes: TINY_PNG, mime: MIME_PNG });
  const concept = conceptWithPhoto(file, MIME_PNG);

  const input = await conceptPhotoInput(concept, port);

  assertEquals(input?.mime, MIME_PNG);
  assertEquals([...(input?.bytes ?? [])], [...TINY_PNG]);
});

Deno.test("browser photo input: an unknown extension without stored metadata is ignored", async () => {
  const port = createMemoryPhotoPort(fixedClock);
  const file = "legacy-photo.gif";
  port.seed(file, { bytes: TINY_PNG, mime: MIME_PNG });
  const concept = fixtureConceptWithoutPhoto();
  concept.answers[QID.photo] = { file };

  assertEquals(await conceptPhotoInput(concept, port), undefined);
});

Deno.test("memory photo port: stored bytes are snapshots instead of mutable input references", async () => {
  const port = createMemoryPhotoPort(fixedClock);
  const bytes = new Uint8Array(TINY_PNG);
  const saved = await port.save({ bytes, mime: MIME_PNG });
  bytes[0] = 0;

  const stored = must(await port.read(saved.file), "opgeslagen foto");
  assertEquals(stored[0], TINY_PNG[0]);
  stored[0] = 0;
  const reread = must(await port.read(saved.file), "opgeslagen foto");
  assertEquals(reread[0], TINY_PNG[0]);
});

Deno.test("memory photo port: mime and size validation match the desktop photo store", async () => {
  const port = createMemoryPhotoPort(fixedClock);
  const mimeMessage = await errorMessage(() =>
    port.save({ bytes: TINY_PNG, mime: "image/gif" })
  );
  const sizeMessage = await errorMessage(() =>
    port.save({
      bytes: new Uint8Array(MAX_PHOTO_BYTES + 1),
      mime: MIME_PNG,
    })
  );

  assertEquals(
    mimeMessage,
    UI_NL_NL.errors[UI_ERROR.photoMimeNotAllowed](),
  );
  assertEquals(sizeMessage, UI_NL_NL.errors[UI_ERROR.photoTooLarge]());
});

Deno.test("browser render port: renders locally with the memory photo bytes embedded", async () => {
  const photoPort = createMemoryPhotoPort(fixedClock);
  const saved = await photoPort.save(pngPhoto());
  const concept = conceptWithPhoto(saved.file, saved.mime);
  const port = createBrowserRenderPort({
    view: fixtureRenderView(),
    photoPort,
    clock: fixedClock,
  });

  const rendered = await port.render(concept);
  const { doc, envelope } = await loadCvPdf(rendered.bytes);
  const photo = extractPhoto(doc);

  assert(rendered.bytes.byteLength > 0);
  assertEquals(envelope.concept.answers[QID.photo], {
    file: saved.file,
    mime: saved.mime,
  });
  if (!photo) throw new Error("ingebedde foto ontbreekt");
  assertEquals(photo.mime, MIME_PNG);
  assertEquals([...photo.bytes], [...TINY_PNG]);
});

function fakeObjectUrls() {
  const created: string[] = [];
  const revoked: string[] = [];
  const urls: ObjectUrls = {
    create: (bytes, mime) => {
      const url = `blob:download-${created.length}-${mime}-${bytes.byteLength}`;
      created.push(url);
      return url;
    },
    revoke: (url) => {
      revoked.push(url);
    },
  };
  return { urls, created, revoked };
}

function manualScheduler() {
  const callbacks: Array<() => void> = [];
  const delays: number[] = [];
  const scheduler: TimeoutScheduler = {
    setTimeout: (callback, delayMs) => {
      callbacks.push(callback);
      delays.push(delayMs);
      return callbacks.length;
    },
    clearTimeout: () => {},
  };
  const runNext = () => {
    const callback = callbacks.shift();
    if (!callback) return false;
    callback();
    return true;
  };
  return { scheduler, delays, runNext };
}

function fakeDownloadDocument(clickFails = false) {
  const anchors: Array<Record<string, unknown>> = [];
  const appended: unknown[] = [];
  const clicks: Array<Record<string, unknown>> = [];
  const removed: Array<Record<string, unknown>> = [];
  const doc = {
    body: {
      appendChild(node: unknown) {
        appended.push(node);
      },
    },
    createElement: () => {
      const anchor: Record<string, unknown> = { href: "", download: "" };
      anchor.click = () => {
        if (clickFails) throw new Error("download geblokkeerd");
        clicks.push(anchor);
      };
      anchor.remove = () => removed.push(anchor);
      anchors.push(anchor);
      return anchor;
    },
  } as unknown as Document;
  return { doc, anchors, appended, clicks, removed };
}

Deno.test("browser download destination: clicks a timestamped pdf object-url download and revokes it after the browser can start", async () => {
  const urls = fakeObjectUrls();
  const dom = fakeDownloadDocument();
  const timer = manualScheduler();
  const destination = createBrowserDownloadDestination({
    urls: urls.urls,
    document: dom.doc,
    clock: fixedClock,
    scheduler: timer.scheduler,
  });
  const bytes = new Uint8Array([37, 80, 68, 70]);

  const result = await destination.exportPdf({
    suggestedBaseName: "CV - Ada Example",
    bytes,
    pageCount: 2,
  });

  assertEquals(result, { fileName: expectedExportName() });
  assertEquals(urls.created.length, 1);
  assertIncludes(urls.created[0], MIME_PDF);
  assertEquals(urls.revoked, []);
  assertEquals(timer.delays, [10_000]);
  assert(timer.runNext());
  assertEquals(urls.revoked, urls.created);
  assertEquals(dom.anchors.length, 1);
  assertEquals(dom.anchors[0].href, urls.created[0]);
  assertEquals(dom.anchors[0].download, expectedExportName());
  assertEquals(dom.appended, dom.anchors);
  assertEquals(dom.clicks, dom.anchors);
  assertEquals(dom.removed, dom.anchors);
});

Deno.test("browser download destination: a failed click revokes the object url immediately", async () => {
  const urls = fakeObjectUrls();
  const dom = fakeDownloadDocument(true);
  const timer = manualScheduler();
  const destination = createBrowserDownloadDestination({
    urls: urls.urls,
    document: dom.doc,
    clock: fixedClock,
    scheduler: timer.scheduler,
  });

  let failure: unknown = null;
  try {
    await destination.exportPdf({
      suggestedBaseName: "CV - Ada Example",
      bytes: new Uint8Array([37, 80, 68, 70]),
      pageCount: 2,
    });
  } catch (cause) {
    failure = cause;
  }

  assert(failure instanceof Error);
  assertEquals(urls.revoked, urls.created);
  assertEquals(timer.delays, []);
});

Deno.test("memory photo port: an imported pdf photo is stored under a fresh resolvable reference", async () => {
  const photoPort = createMemoryPhotoPort(fixedClock);
  const source = fixtureConceptWithoutPhoto();
  const bytes = await pdfWithConcept(source, [
    { name: pngAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
  ]);

  const concept = await importPdfDraft(bytes, {
    photoPort,
    clock: fixedClock,
  });
  const file = photoFileName(concept.answers[QID.photo]);

  assert(file?.startsWith("foto-"));
  assertEquals([...(await photoPort.read(file ?? "") ?? [])], [...TINY_PNG]);
});

async function withoutBindings(run: () => Promise<void>): Promise<void> {
  const target = globalThis as Record<string, unknown>;
  const original = target.bindings;
  delete target.bindings;
  try {
    await run();
  } finally {
    if (original === undefined) {
      delete target.bindings;
    } else {
      target.bindings = original;
    }
  }
}

async function withoutCreateObjectURL(
  run: () => void | Promise<void>,
): Promise<void> {
  const original = URL.createObjectURL;
  URL.createObjectURL = undefined as unknown as typeof URL.createObjectURL;
  try {
    await run();
  } finally {
    URL.createObjectURL = original;
  }
}

async function captureAnchorClicks(
  run: (clicked: Element[]) => Promise<void>,
): Promise<void> {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  const original = proto.click;
  const clicked: Element[] = [];
  proto.click = function (this: Element) {
    clicked.push(this);
  };
  try {
    await run(clicked);
  } finally {
    if (original === undefined) {
      delete proto.click;
    } else {
      proto.click = original;
    }
  }
}

Deno.test("wizard runtime composition: without bindings photo, preview and export services work locally", async () => {
  await withoutBindings(async () => {
    await captureAnchorClicks(async (clicked) => {
      createPreactDocument();
      const timer = manualScheduler();
      const services = createWizardRuntimeServices(
        fixtureRenderView(),
        detectRuntime(),
        fixedClock,
        timer.scheduler,
      );
      if (!services.photo || !services.preview || !services.exportServices) {
        throw new Error("browser-services ontbreken");
      }
      const saved = await services.photo.port.save(pngPhoto());
      const concept = conceptWithPhoto(saved.file, saved.mime);

      const rendered = await services.preview.port.render(concept);
      const exported = await services.exportServices.port.exportPdf(concept);

      assert(rendered.bytes.byteLength > 0);
      assertEquals(exported, {
        pageCount: 1,
        fileName: expectedExportName(),
        written: false,
      });
      assert(timer.runNext());
      assertEquals(clicked.length, 1);
      assertEquals(
        (clicked[0] as unknown as { download: string }).download,
        expectedExportName(),
      );
    });
  });
});

Deno.test("wizard runtime composition: without object-url support the browser services degrade to null", async () => {
  await withoutBindings(async () => {
    await withoutCreateObjectURL(() => {
      const services = createWizardRuntimeServices(
        fixtureRenderView(),
        detectRuntime(),
        fixedClock,
      );
      assertEquals(services.photo, null);
      assertEquals(services.preview, null);
      assertEquals(services.exportServices, null);
    });
  });
});

Deno.test("wizard runtime composition: installed desktop bindings keep precedence over browser ports", async () => {
  const target = globalThis as Record<string, unknown>;
  const original = target.bindings;
  const calls: string[] = [];
  target.bindings = {
    savePhoto: (input: { mime: string }) =>
      Promise.resolve({ file: "desktop.png", mime: input.mime }),
    deletePhoto: () => Promise.resolve({ ok: true }),
    loadPhoto: () => Promise.resolve(null),
    renderPdf: () => {
      calls.push("renderPdf");
      return Promise.resolve({ bytes: new Uint8Array([1]), pageCount: 7 });
    },
    exportSession: () => {
      calls.push("exportSession");
      return Promise.resolve({ path: "/tmp/desktop.pdf", pageCount: 7 });
    },
  };
  try {
    createPreactDocument();
    const services = createWizardRuntimeServices(
      fixtureRenderView(),
      detectRuntime(),
      fixedClock,
    );
    if (!services.photo || !services.preview || !services.exportServices) {
      throw new Error("desktop-services ontbreken");
    }
    const saved = await services.photo.port.save(pngPhoto());
    const rendered = await services.preview.port.render(
      fixtureConceptWithoutPhoto(),
    );
    const exported = await services.exportServices.port.exportPdf(
      fixtureConceptWithoutPhoto(),
    );

    assertEquals(saved.file, "desktop.png");
    assertEquals(rendered.pageCount, 7);
    assertEquals(exported, {
      pageCount: 7,
      path: "/tmp/desktop.pdf",
      written: true,
    });
    assertEquals(calls, ["renderPdf", "exportSession"]);
  } finally {
    if (original === undefined) {
      delete target.bindings;
    } else {
      target.bindings = original;
    }
  }
});
