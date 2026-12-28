import { decodeCvPdf } from "./application/decode-cv-pdf.ts";
import { reconcileImportedPhoto } from "./application/photo-visibility.ts";
import { systemClock } from "./clock.ts";
import { QID } from "./constants/qids.ts";
import { isPresent } from "./guards.ts";
import { photoStore } from "./store/photos.ts";
import type { Clock } from "./types/clock.ts";
import type { PhotoInput } from "./types/pdf.ts";
import type { ConceptFile, DecodedCvPdf, ImportedCv } from "./types/session.ts";
import type { PhotoStore } from "./types/storage.ts";

async function restorePhoto(
  concept: ConceptFile,
  photo: PhotoInput | null,
  store: PhotoStore,
): Promise<void> {
  if (!isPresent(photo)) return;
  const saved = await store.save(photo.bytes, photo.mime);
  concept.answers[QID.photo] = { file: saved.file, mime: saved.mime };
}

export async function persistDecodedCv(
  decoded: DecodedCvPdf,
  store: PhotoStore = photoStore,
): Promise<ImportedCv> {
  const concept = reconcileImportedPhoto(decoded.concept, decoded.photo);
  await restorePhoto(concept, decoded.photo, store);
  return { concept };
}

export async function importCvPdf(
  bytes: Uint8Array,
  clock: Clock = systemClock,
  store: PhotoStore = photoStore,
): Promise<ImportedCv> {
  return await persistDecodedCv(await decodeCvPdf(bytes, clock), store);
}
