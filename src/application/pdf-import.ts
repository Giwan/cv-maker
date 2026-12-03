import { systemClock } from "../clock.ts";
import { QID } from "../constants/qids.ts";
import { isPresent } from "../guards.ts";
import type { PdfImportOptions } from "../types/application.ts";
import type { PhotoPort } from "../types/application.ts";
import type { PhotoInput } from "../types/pdf.ts";
import type { ConceptFile } from "../types/session.ts";
import { decodeCvPdf } from "./decode-cv-pdf.ts";
import { copyValue } from "./immutable.ts";

async function persistImportedPhoto(
  concept: ConceptFile,
  photo: PhotoInput | null,
  photoPort: PhotoPort | null | undefined,
): Promise<void> {
  if (!isPresent(photo) || !isPresent(photoPort)) return;
  const saved = await photoPort.save(photo);
  concept.answers[QID.photo] = { file: saved.file, mime: saved.mime };
}

export async function importPdfDraft(
  bytes: Uint8Array,
  options: PdfImportOptions = {},
): Promise<ConceptFile> {
  const clock = options.clock ?? systemClock;
  const decoded = await decodeCvPdf(bytes, clock);
  const concept = copyValue(decoded.concept);
  await persistImportedPhoto(concept, decoded.photo, options.photoPort);
  return concept;
}
