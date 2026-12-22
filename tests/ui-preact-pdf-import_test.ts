import { h } from "preact";
import { assertEquals } from "./assert.ts";
import {
  FIXTURE_PHOTO_FILE,
  fixtureConcept,
  fixtureConceptWithoutPhoto,
  pdfWithConcept,
  TINY_PNG,
} from "./char-pdf-fixtures.ts";
import {
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { assert as assertPresent, isPresent, isString } from "../src/guards.ts";
import { MIME_PNG, PHOTO_EXTENSION } from "../src/constants/media.ts";
import { PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { QID } from "../src/constants/qids.ts";
import { defaultQuestions } from "../src/questions.ts";
import type { BrowserPhotoPort } from "../src/types/application.ts";
import type { Clock } from "../src/types/clock.ts";
import type {
  PdfImportFlow,
  PdfImportFlowOptions,
} from "../src/types/ui/import.ts";
import { usePdfImport } from "../src/ui-preact/use-pdf-import.ts";
import { APP_VERSION } from "../src/version.ts";
import { createBrowserStorageCoordinator } from "../src/runtime/browser/browser-storage-coordinator.ts";
import { createMemoryDraftStore } from "../src/runtime/browser/memory-draft-store.ts";
import { createMemoryPhotoPort } from "../src/runtime/browser/memory-photo-port.ts";

const FIXED_MOMENT = new Date("2026-02-03T04:05:06.000Z");

const fixedClock: Clock = {
  now: () => new Date(FIXED_MOMENT.getTime()),
};

function pngAttachmentName(): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${PHOTO_EXTENSION[MIME_PNG]}`;
}

function ImportProbe(
  { options, holder }: {
    options: PdfImportFlowOptions;
    holder: { current: PdfImportFlow | null };
  },
) {
  holder.current = usePdfImport(options);
  return null;
}

async function importHarness() {
  const doc = createPreactDocument();
  const controller = createSessionController({
    questions: defaultQuestions(),
    appVersion: APP_VERSION,
    clock: fixedClock,
  });
  const events: string[] = [];
  const inner = createMemoryPhotoPort(fixedClock);
  let failNextPhotoSave = false;
  const photoPort: BrowserPhotoPort = {
    ...inner,
    save: async (input) => {
      events.push("save");
      if (failNextPhotoSave) throw new Error("foto opslaan mislukt");
      return await inner.save(input);
    },
    clear: () => {
      events.push("clear");
      inner.clear();
    },
  };
  const browserStorage = createBrowserStorageCoordinator({
    controller,
    store: createMemoryDraftStore(),
    photoPort,
    appVersion: APP_VERSION,
    clock: fixedClock,
  });
  function saveCurrentDraft(): Promise<void> {
    const concept = controller.snapshot().concept;
    assertPresent(concept, "Expected a concept");
    return browserStorage.save(concept);
  }

  const holder: { current: PdfImportFlow | null } = { current: null };
  const opened: string[] = [];
  renderInto(
    doc,
    h(ImportProbe, {
      options: {
        controller,
        photoPort,
        browserStorage,
        saveNow: saveCurrentDraft,
        claimActivation: () => Promise.resolve(true),
        onOpened: (notice) => opened.push(notice),
        openWizard: () => {},
      },
      holder,
    }) as never,
  );
  await flushEffects();
  return {
    holder,
    controller,
    photoPort,
    events,
    opened,
    failPhotoSave: () => {
      failNextPhotoSave = true;
    },
  };
}

Deno.test("pdf import: the embedded photo survives the draft reset and stays loadable", async () => {
  const { holder, controller, photoPort, events } = await importHarness();
  const questions = defaultQuestions();
  const concept = fixtureConceptWithoutPhoto();
  concept.questions = { id: questions.id, version: questions.version };
  const bytes = await pdfWithConcept(concept, [
    { name: pngAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
  ]);

  const flow = holder.current;
  if (!isPresent(flow)) {
    throw new Error("de import-flow is niet geïnitialiseerd");
  }
  await flow.openPdf(bytes);
  await flushEffects();

  const adopted = controller.snapshot().concept;
  const answer = adopted?.answers[QID.photo] as { file?: unknown } | undefined;
  const file = answer?.file;
  if (!isString(file)) {
    throw new Error("het concept mist een foto");
  }
  const stored = await photoPort.read(file);
  if (!isPresent(stored)) {
    throw new Error("de foto is na de import niet meer op te laden");
  }
  assertEquals([...stored], [...TINY_PNG]);
  assertEquals(events, ["save", "clear"]);
});

Deno.test("pdf import: a photo-save failure leaves the previous draft and photo untouched", async () => {
  const { holder, controller, photoPort, events, failPhotoSave } =
    await importHarness();
  const previous = fixtureConcept();
  controller.adoptConcept(previous);
  photoPort.seed(FIXTURE_PHOTO_FILE, { bytes: TINY_PNG, mime: MIME_PNG });
  failPhotoSave();
  const questions = defaultQuestions();
  const imported = fixtureConceptWithoutPhoto();
  imported.questions = { id: questions.id, version: questions.version };
  const bytes = await pdfWithConcept(imported, [
    { name: pngAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
  ]);
  const flow = holder.current;
  assertPresent(flow, "Expected an import flow");

  let failed = false;
  try {
    await flow.openPdf(bytes);
  } catch {
    failed = true;
  }

  assertEquals(failed, true);
  assertEquals(controller.snapshot().concept, previous);
  const preserved = await photoPort.read(FIXTURE_PHOTO_FILE);
  assertPresent(preserved, "Expected the previous photo to remain");
  assertEquals([...preserved], [...TINY_PNG]);
  assertEquals(events, ["save"]);
});
