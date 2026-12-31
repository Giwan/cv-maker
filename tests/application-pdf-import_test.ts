import { assert, assertEquals } from "./assert.ts";
import {
  errorMessage,
  fixtureConcept,
  fixtureConceptWithoutPhoto,
  pdfWithAttachments,
  pdfWithConcept,
  TINY_PNG,
} from "./char-pdf-fixtures.ts";
import { MIME_PNG, PHOTO_EXTENSION } from "../src/constants/media.ts";
import { PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { QID } from "../src/constants/qids.ts";
import { importPdfDraft } from "../src/application/pdf-import.ts";
import type { PhotoPort } from "../src/types/application.ts";
import type { PhotoInput } from "../src/types/pdf.ts";

function pngAttachmentName(): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${PHOTO_EXTENSION[MIME_PNG]}`;
}

function fakePhotoPort() {
  const saved: PhotoInput[] = [];
  const port: PhotoPort = {
    save: (input) => {
      saved.push(input);
      return Promise.resolve({ file: "foto-test.png", mime: input.mime });
    },
    remove: () => Promise.resolve(),
    read: () => Promise.resolve(null),
  };
  return { port, saved };
}

Deno.test("pdf-import: a valid cv-pdf decodes into a concept with its answers", async () => {
  const source = fixtureConceptWithoutPhoto();
  const bytes = await pdfWithConcept(source);
  const concept = await importPdfDraft(bytes);
  assertEquals(concept.answers[QID.name], "Ada Example");
  assertEquals(concept.answers[QID.photo], undefined);
});

Deno.test("pdf-import: a structurally invalid concept fails as damaged data", async () => {
  const source = fixtureConceptWithoutPhoto();
  const bytes = await pdfWithConcept({
    ...source,
    questions: { id: "", version: source.questions.version },
  });

  const message = await errorMessage(() => importPdfDraft(bytes));

  assertEquals(message, "De CV-gegevens in deze pdf zijn beschadigd.");
});

Deno.test("pdf-import: an embedded photo is persisted through the photo port and referenced in the answers", async () => {
  const source = fixtureConceptWithoutPhoto();
  const bytes = await pdfWithConcept(source, [
    { name: pngAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
  ]);
  const { port, saved } = fakePhotoPort();
  const concept = await importPdfDraft(bytes, { photoPort: port });
  assertEquals(saved.length, 1);
  assertEquals([...saved[0].bytes], [...TINY_PNG]);
  const answer = concept.answers[QID.photo] as {
    file?: unknown;
    mime?: unknown;
  };
  assertEquals(answer.file, "foto-test.png");
  assertEquals(answer.mime, MIME_PNG);
});

Deno.test("pdf-import: without a photo port the photo is not persisted but the import succeeds", async () => {
  const source = fixtureConceptWithoutPhoto();
  const bytes = await pdfWithConcept(source, [
    { name: pngAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
  ]);
  const concept = await importPdfDraft(bytes, { photoPort: null });
  assertEquals(concept.answers[QID.name], "Ada Example");
});

Deno.test("pdf-import: a hidden PDF without its attachment clears the unavailable photo answer", async () => {
  const base = fixtureConcept();
  const source = { ...base, ui: { ...base.ui, photoHidden: true } };
  const bytes = await pdfWithConcept(source);

  const concept = await importPdfDraft(bytes);

  assertEquals(concept.answers[QID.photo], undefined);
  assertEquals(concept.ui.photoHidden, true);
  assertEquals(source.answers[QID.photo], base.answers[QID.photo]);
});

Deno.test("pdf-import: random bytes fail as an invalid pdf", async () => {
  const message = await errorMessage(() =>
    importPdfDraft(new Uint8Array([1, 2, 3, 4]))
  );
  assertEquals(message, "Dit bestand is geen geldige pdf.");
});

Deno.test("pdf-import: a pdf without cv data fails with the missing-data message", async () => {
  const bytes = await pdfWithAttachments(null);
  const message = await errorMessage(() => importPdfDraft(bytes));
  assertEquals(message, "Deze pdf bevat geen CV-gegevens van CV-Maker.");
});

Deno.test("pdf-import: a foreign payload kind fails with the wrong-maker message", async () => {
  const concept = fixtureConcept();
  const payload = JSON.stringify({
    kind: "something-else",
    schemaVersion: concept.schemaVersion,
    exportedAt: "2026-01-01T10:00:00.000Z",
    source: { app: "CV-Maker", appVersion: "test" },
    concept,
  });
  const bytes = await pdfWithAttachments(payload);
  const message = await errorMessage(() => importPdfDraft(bytes));
  assertEquals(message, "Deze pdf is niet door CV-Maker gemaakt.");
});

Deno.test("pdf-import: a mismatched schema version fails with the version message", async () => {
  const concept = fixtureConcept();
  const payload = JSON.stringify({
    kind: "cv-maker/cv",
    schemaVersion: 999,
    exportedAt: "2026-01-01T10:00:00.000Z",
    source: { app: "CV-Maker", appVersion: "test" },
    concept,
  });
  const bytes = await pdfWithAttachments(payload);
  const message = await errorMessage(() => importPdfDraft(bytes));
  assertEquals(
    message,
    "Deze CV-pdf is gemaakt met een andere versie van CV-Maker.",
  );
});

Deno.test("pdf-import: a failing photo store propagates instead of silently dropping the photo", async () => {
  const source = fixtureConceptWithoutPhoto();
  const bytes = await pdfWithConcept(source, [
    { name: pngAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
  ]);
  const port: PhotoPort = {
    save: () => Promise.reject(new Error("schijf vol")),
    remove: () => Promise.resolve(),
    read: () => Promise.resolve(null),
  };
  const message = await errorMessage(() =>
    importPdfDraft(bytes, { photoPort: port })
  );
  assert(message.includes("schijf vol"), "de opslagfout wordt niet verzwegen");
});
