import { systemClock } from "../clock.ts";
import {
  MAX_PHOTO_BYTES,
  PHOTO_MIME_ERROR,
  PHOTO_MIME_TYPES,
  PHOTO_SIZE_ERROR,
} from "../constants/media.ts";
import { QID } from "../constants/qids.ts";
import { extensionForMime, mimeForFile, photoFileName } from "../media.ts";
import { appDataDir, photoPath } from "../paths.ts";
import { ensureDir, removeFile } from "../storage.ts";
import type { Clock } from "../types/clock.ts";
import type { PhotoInput } from "../types/pdf.ts";
import type { ConceptFile } from "../types/session.ts";
import type { PhotoStore, StoredPhotoReference } from "../types/storage.ts";

const ALLOWED_MIME = new Set<string>(PHOTO_MIME_TYPES);

export async function savePhoto(
  bytes: Uint8Array,
  mime: string,
  clock: Clock = systemClock,
): Promise<StoredPhotoReference> {
  if (!ALLOWED_MIME.has(mime)) {
    throw new Error(PHOTO_MIME_ERROR);
  }
  if (bytes.byteLength > MAX_PHOTO_BYTES) {
    throw new Error(PHOTO_SIZE_ERROR);
  }
  const extension = extensionForMime(mime);
  const file = `foto-${clock.now().getTime()}.${extension}`;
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
