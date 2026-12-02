import { QID } from "./constants/qids.ts";
import { isPresent } from "./guards.ts";
import { extractPhoto, loadCvPdf } from "./pdf/data.ts";
import { savePhoto } from "./store/photos.ts";
import type { PhotoInput } from "./types/pdf.ts";
import type { ImportedCv } from "./types/session.ts";

async function restorePhoto(
  concept: ImportedCv["concept"],
  photo: PhotoInput | null,
): Promise<void> {
  if (!isPresent(photo)) return;
  const saved = await savePhoto(photo.bytes, photo.mime);
  concept.answers[QID.photo] = { file: saved.file, mime: saved.mime };
}

export async function importCvPdf(bytes: Uint8Array): Promise<ImportedCv> {
  const { doc, envelope } = await loadCvPdf(bytes);
  const concept = envelope.concept;
  concept.meta.updatedAt = new Date().toISOString();
  await restorePhoto(concept, extractPhoto(doc));
  return { concept };
}
