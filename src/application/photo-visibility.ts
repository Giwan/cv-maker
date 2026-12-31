import { QID } from "../constants/qids.ts";
import { isPresent, orFalse } from "../guards.ts";
import type { PhotoInput } from "../types/pdf.ts";
import type { ConceptFile } from "../types/session.ts";
import { copyValue } from "./immutable.ts";

export function isPhotoHidden(
  concept: ConceptFile | null | undefined,
): boolean {
  return orFalse(concept?.ui.photoHidden);
}

export function photoInputFor(
  concept: ConceptFile,
  photo: PhotoInput | undefined,
): PhotoInput | undefined {
  return isPhotoHidden(concept) ? undefined : photo;
}

export function reconcileImportedPhoto(
  concept: ConceptFile,
  photo: PhotoInput | null,
): ConceptFile {
  const next = copyValue(concept);
  if (!isPhotoHidden(next) || isPresent(photo)) return next;
  delete next.answers[QID.photo];
  return next;
}
