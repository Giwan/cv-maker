import {
  isAllowedPhotoMime,
  isWithinPhotoSize,
} from "../application/photo-validation.ts";
import { codedError } from "../coded-error.ts";
import { systemClock } from "../clock.ts";
import { UI_ERROR } from "../constants/errors.ts";
import { QID } from "../constants/qids.ts";
import { assert } from "../guards.ts";
import { extensionForMime, mimeForFile, photoFileName } from "../media.ts";
import { appDataDir, photoPath } from "../paths.ts";
import { ensureDir, removeFile } from "../storage.ts";
import type { Clock } from "../types/clock.ts";
import type { PhotoInput } from "../types/pdf.ts";
import type { ConceptFile } from "../types/session.ts";
import type { PhotoStore, StoredPhotoReference } from "../types/storage.ts";

function uniquePhotoFileName(extension: string, clock: Clock): string {
  const stamp = clock.now().getTime();
  const entropy = crypto.randomUUID().slice(0, 8);
  return `foto-${stamp}-${entropy}.${extension}`;
}

export async function savePhoto(
  bytes: Uint8Array,
  mime: string,
  clock: Clock = systemClock,
): Promise<StoredPhotoReference> {
  assert(isAllowedPhotoMime(mime), codedError(UI_ERROR.photoMimeNotAllowed));
  assert(
    isWithinPhotoSize(bytes.byteLength),
    codedError(UI_ERROR.photoTooLarge),
  );
  const extension = extensionForMime(mime);
  const file = uniquePhotoFileName(extension, clock);
  await ensureDir(appDataDir());
  await Deno.writeFile(photoPath(file), bytes);
  return { file, mime };
}

export async function loadPhoto(file: string): Promise<Uint8Array | null> {
  try {
    return await Deno.readFile(photoPath(file));
  } catch {
    return null;
  }
}

export async function deletePhoto(name: string): Promise<void> {
  await removeFile(photoPath(name));
}

export async function readPhotoFor(
  concept: ConceptFile,
): Promise<PhotoInput | undefined> {
  const file = photoFileName(concept.answers?.[QID.photo]);
  if (!file) return undefined;
  try {
    const bytes = await Deno.readFile(photoPath(file));
    return { bytes, mime: mimeForFile(file) };
  } catch {
    return undefined;
  }
}

export const photoStore: PhotoStore = {
  save: savePhoto,
  load: loadPhoto,
  remove: deletePhoto,
  readFor: readPhotoFor,
};
