import { codedError } from "../coded-error.ts";
import { UI_ERROR } from "../constants/errors.ts";
import { QID } from "../constants/qids.ts";
import { assert, isNonNullObject } from "../guards.ts";
import { conceptPath } from "../paths.ts";
import { readJson, removeFile, writeJsonAtomic } from "../storage.ts";
import type { ConceptFile } from "../types/session.ts";
import type { ConceptStore } from "../types/storage.ts";
import { photoFileName } from "../media.ts";
import { deletePhoto } from "./photos.ts";

export async function loadConcept(): Promise<ConceptFile | null> {
  return await readJson<ConceptFile>(conceptPath());
}

export async function saveConcept(concept: ConceptFile): Promise<void> {
  assert(isNonNullObject(concept), codedError(UI_ERROR.invalidConcept));
  await writeJsonAtomic(conceptPath(), concept);
}

export async function clearConcept(): Promise<void> {
  const concept = await loadConcept();
  const photo = photoFileName(concept?.answers?.[QID.photo]);
  if (photo) await deletePhoto(photo);
  await removeFile(conceptPath());
}

export const conceptStore: ConceptStore = {
  load: loadConcept,
  save: saveConcept,
  clear: clearConcept,
};
