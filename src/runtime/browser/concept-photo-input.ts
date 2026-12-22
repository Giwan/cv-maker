import { allowedPhotoReference } from "../../application/photo-validation.ts";
import { QID } from "../../constants/qids.ts";
import { isPresent } from "../../guards.ts";
import type { PhotoPort } from "../../types/application.ts";
import type { PhotoInput } from "../../types/pdf.ts";
import type { ConceptFile } from "../../types/session.ts";

async function readPhotoBytes(
  photoPort: PhotoPort,
  file: string,
): Promise<Uint8Array | null> {
  try {
    return await photoPort.read(file);
  } catch {
    return null;
  }
}

export async function conceptPhotoInput(
  concept: ConceptFile,
  photoPort: PhotoPort | null,
): Promise<PhotoInput | undefined> {
  if (!isPresent(photoPort)) return undefined;
  const reference = allowedPhotoReference(concept.answers[QID.photo]);
  if (!isPresent(reference)) return undefined;
  const bytes = await readPhotoBytes(photoPort, reference.file);
  if (!isPresent(bytes)) return undefined;
  return { bytes, mime: reference.mime };
}
