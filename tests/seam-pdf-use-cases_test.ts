import { assertEquals } from "./assert.ts";
import {
  fixtureConcept,
  fixtureConceptWithoutPhoto,
  pdfWithConcept,
  resolvedFixtureQuestions,
  TINY_PNG,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import { decodeCvPdf } from "../src/application/decode-cv-pdf.ts";
import { renderConceptPdf } from "../src/application/render-concept-pdf.ts";
import { persistDecodedCv } from "../src/cv-import.ts";
import { MIME_PNG, PHOTO_EXTENSION } from "../src/constants/media.ts";
import { PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { QID } from "../src/constants/qids.ts";
import { extractPhoto, loadCvPdf } from "../src/pdf/data.ts";
import type { Clock } from "../src/types/clock.ts";
import type { PhotoInput } from "../src/types/pdf.ts";
import type { PhotoStore } from "../src/types/storage.ts";

const FIXED_MOMENT = new Date("2026-02-03T04:05:06.000Z");

const fixedClock: Clock = {
  now: () => new Date(FIXED_MOMENT.getTime()),
};

function pngAttachmentName(): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${PHOTO_EXTENSION[MIME_PNG]}`;
}

function memoryPhotoStore() {
  const saved: PhotoInput[] = [];
  const store: PhotoStore = {
    save: (bytes, mime) => {
      saved.push({ bytes, mime });
      return Promise.resolve({ file: "memory-photo.png", mime });
    },
    load: () => Promise.resolve(null),
    remove: () => Promise.resolve(),
    readFor: () => Promise.resolve(undefined),
  };
  return { saved, store };
}

Deno.test("renderConceptPdf is a pure render use case with an injectable envelope clock", async () => {
  const concept = fixtureConceptWithoutPhoto();
  const rendered = await renderConceptPdf({
    concept,
    questions: resolvedFixtureQuestions(),
    clock: fixedClock,
  });
  const { envelope } = await loadCvPdf(rendered.bytes);

  assertEquals(rendered.pageCount, 1);
  assertEquals(envelope.concept, concept);
  assertEquals(envelope.exportedAt, FIXED_MOMENT.toISOString());
});

Deno.test("renderConceptPdf omits a hidden photo and its attachment without deleting the draft answer", async () => {
  const base = fixtureConcept();
  const concept = { ...base, ui: { ...base.ui, photoHidden: true } };
  const photo = { bytes: TINY_PNG, mime: MIME_PNG };

  const hidden = await renderConceptPdf({
    concept,
    questions: resolvedFixtureQuestions(),
    photo,
    clock: fixedClock,
  });
  const hiddenPdf = await loadCvPdf(hidden.bytes);

  assertEquals(extractPhoto(hiddenPdf.doc), null);
  assertEquals(
    hiddenPdf.envelope.concept.answers[QID.photo],
    concept.answers[QID.photo],
  );
  assertEquals(concept.answers[QID.photo], base.answers[QID.photo]);

  const visible = await renderConceptPdf({
    concept: base,
    questions: resolvedFixtureQuestions(),
    photo,
    clock: fixedClock,
  });
  const visiblePdf = await loadCvPdf(visible.bytes);
  assertEquals(extractPhoto(visiblePdf.doc)?.mime, MIME_PNG);
});

Deno.test("decodeCvPdf returns draft and photo bytes without persisting the photo", async () => {
  await withTempDirs(async ({ dataDir }) => {
    const source = fixtureConcept();
    const bytes = await pdfWithConcept(source, [
      { name: pngAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
    ]);
    const decoded = await decodeCvPdf(bytes, fixedClock);
    const storedNames: string[] = [];
    for await (const entry of Deno.readDir(dataDir)) {
      storedNames.push(entry.name);
    }

    assertEquals(decoded.concept.meta.updatedAt, FIXED_MOMENT.toISOString());
    assertEquals(decoded.concept.answers, source.answers);
    assertEquals(decoded.photo?.mime, MIME_PNG);
    assertEquals([...(decoded.photo?.bytes ?? [])], [...TINY_PNG]);
    assertEquals(storedNames, []);
  });
});

Deno.test("persistDecodedCv stores decoded photo bytes through the PhotoStore port", async () => {
  const concept = fixtureConceptWithoutPhoto();
  const memory = memoryPhotoStore();
  const imported = await persistDecodedCv(
    { concept, photo: { bytes: TINY_PNG, mime: MIME_PNG } },
    memory.store,
  );

  assertEquals(memory.saved, [{ bytes: TINY_PNG, mime: MIME_PNG }]);
  assertEquals(imported.concept.answers[QID.photo], {
    file: "memory-photo.png",
    mime: MIME_PNG,
  });
});

Deno.test("persistDecodedCv keeps a stale photo answer when no photo was decoded", async () => {
  const concept = fixtureConcept();
  const staleAnswer = concept.answers[QID.photo];
  const memory = memoryPhotoStore();
  const imported = await persistDecodedCv(
    { concept, photo: null },
    memory.store,
  );

  assertEquals(memory.saved, []);
  assertEquals(imported.concept.answers[QID.photo], staleAnswer);
});

Deno.test("hidden PDF import clears only the unavailable hidden photo answer", async () => {
  const base = fixtureConcept();
  const concept = { ...base, ui: { ...base.ui, photoHidden: true } };
  const rendered = await renderConceptPdf({
    concept,
    questions: resolvedFixtureQuestions(),
    photo: { bytes: TINY_PNG, mime: MIME_PNG },
    clock: fixedClock,
  });
  const decoded = await decodeCvPdf(rendered.bytes, fixedClock);
  const memory = memoryPhotoStore();

  const imported = await persistDecodedCv(decoded, memory.store);

  assertEquals(memory.saved, []);
  assertEquals(imported.concept.answers[QID.photo], undefined);
  assertEquals(imported.concept.ui.photoHidden, true);
  assertEquals(decoded.concept.answers[QID.photo], base.answers[QID.photo]);
});
