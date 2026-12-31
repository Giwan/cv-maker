import { systemClock } from "../clock.ts";
import { QID } from "../constants/qids.ts";
import { isPresent } from "../guards.ts";
import type { PdfImportOptions } from "../types/application.ts";
import type { PhotoPort } from "../types/application.ts";
import type { PhotoInput } from "../types/pdf.ts";
import type { ConceptFile, DecodedCvPdf } from "../types/session.ts";
import { decodeCvPdf } from "./decode-cv-pdf.ts";
import { reconcileImportedPhoto } from "./photo-visibility.ts";

async function persistImportedPhoto(
  concept: ConceptFile,
  photo: PhotoInput | null,
  photoPort: PhotoPort | null | undefined,
): Promise<void> {
  if (!isPresent(photo)) return;
  if (!isPresent(photoPort)) return;
  const saved = await photoPort.save(photo);
  concept.answers[QID.photo] = { file: saved.file, mime: saved.mime };
}

export async function decodePdfImport(
  bytes: Uint8Array,
  options: PdfImportOptions = {},
): Promise<DecodedCvPdf> {
  return await decodeCvPdf(bytes, options.clock ?? systemClock);
}

export async function persistDecodedPdfImport(
  decoded: DecodedCvPdf,
  photoPort: PhotoPort | null | undefined,
): Promise<ConceptFile> {
  const concept = reconcileImportedPhoto(decoded.concept, decoded.photo);
  await persistImportedPhoto(concept, decoded.photo, photoPort);
  return concept;
}

export async function importPdfDraft(
  bytes: Uint8Array,
  options: PdfImportOptions = {},
): Promise<ConceptFile> {
  return await persistDecodedPdfImport(
    await decodePdfImport(bytes, options),
    options.photoPort,
  );
}
