import { appDataDir, photoPath } from "../paths.ts";
import { ensureDir, removeFile } from "../storage.ts";
import type { ConceptFile } from "../types/session.ts";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png"]);
const MAX_PHOTO_BYTES = 5_000_000;

/** Haalt de bestandsnaam uit `{ file }` of een losse string. */
export function photoFileName(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  const file = (value as { file?: string } | null)?.file;
  return typeof file === "string" && file ? file : null;
}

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
  const extension = mime === "image/png" ? "png" : "jpg";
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

/** Leest de foto van een concept, met het juiste MIME-type. */
export async function readPhotoFor(
  concept: ConceptFile,
): Promise<{ bytes: Uint8Array; mime: string } | undefined> {
  const file = photoFileName(concept.answers?.["basics.photo"]);
  if (!file) return undefined;
  try {
    const bytes = await Deno.readFile(photoPath(file));
    const mime = file.endsWith(".png") ? "image/png" : "image/jpeg";
    return { bytes, mime };
  } catch {
    return undefined;
  }
}
