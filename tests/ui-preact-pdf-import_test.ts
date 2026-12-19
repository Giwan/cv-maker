import { h } from "preact";
import { assertEquals } from "./assert.ts";
import {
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
import { isPresent, isString } from "../src/guards.ts";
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
  const photoPort: BrowserPhotoPort = {
    ...inner,
    save: async (input) => {
      events.push("save");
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
  const holder: { current: PdfImportFlow | null } = { current: null };
  const opened: string[] = [];
  renderInto(
    doc,
    h(ImportProbe, {
      options: {
        controller,
        photoPort,
        browserStorage,
        saveNow: () => browserStorage.saveNow(),
        claimActivation: () => Promise.resolve(true),
        onOpened: (notice) => opened.push(notice),
        openWizard: () => {},
      },
      holder,
    }) as never,
  );
  await flushEffects();
  return { holder, controller, photoPort, events, opened };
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
  assertEquals(events, ["clear", "save"]);
});
