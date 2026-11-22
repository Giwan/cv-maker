import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "../constants/media.ts";
import { QID } from "../constants/qids.ts";
import { extensionForMime, mimeForFile, photoFileName } from "../media.ts";
import { appDataDir, photoPath } from "../paths.ts";
import { ensureDir, removeFile } from "../storage.ts";
import type { ConceptFile } from "../types/session.ts";

const ALLOWED_MIME = new Set<string>(PHOTO_MIME_TYPES);

export async function savePhoto(
  bytes: Uint8Array,
  mime: string,
): Promise<{ file: string; mime: string }> {
  if (!ALLOWED_MIME.has(mime)) {
    throw new Error("Alleen JPEG- of PNG-foto's zijn toegestaan.");
  }
  if (bytes.byteLength > MAX_PHOTO_BYTES) {
    throw new Error("De foto is groter dan 5 MB.");
  }
  const extension = extensionForMime(mime);
  const file = `foto-${Date.now()}.${extension}`;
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
): Promise<{ bytes: Uint8Array; mime: string } | undefined> {
  const file = photoFileName(concept.answers?.[QID.photo]);
  if (!file) return undefined;
  try {
    const bytes = await Deno.readFile(photoPath(file));
    return { bytes, mime: mimeForFile(file) };
  } catch {
    return undefined;
  }
}
