import { assert, assertEquals } from "./assert.ts";
import {
  fixtureConceptWithoutPhoto,
  pdfWithConcept,
  TINY_PNG,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import { MIME_PNG, PHOTO_EXTENSION } from "../src/constants/media.ts";
import { PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { QID } from "../src/constants/qids.ts";
import { importCvPdf } from "../src/cv-import.ts";
import { isString } from "../src/guards.ts";
import { loadPhoto } from "../src/store/photos.ts";

function pngAttachmentName(): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${PHOTO_EXTENSION[MIME_PNG]}`;
}

Deno.test("import adds a photo answer whenever a recognized photo attachment exists", async () => {
  await withTempDirs(async () => {
    const source = fixtureConceptWithoutPhoto();
    const bytes = await pdfWithConcept(source, [
      { name: pngAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
    ]);
    const imported = await importCvPdf(bytes);
    const answer = imported.concept.answers[QID.photo] as {
      file?: unknown;
      mime?: unknown;
    };

    if (!isString(answer.file)) {
      throw new Error("foto-antwoord ontbreekt");
    }
    assert(
      answer.file.startsWith("foto-"),
      "de foto krijgt een nieuwe bestandsnaam",
    );
    assertEquals(answer.mime, MIME_PNG);
    assertEquals([...(await loadPhoto(answer.file) ?? [])], [...TINY_PNG]);
  });
});
