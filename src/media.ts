import {
  MIME_PNG,
  PHOTO_EXTENSION,
  PHOTO_MIME_TYPES,
} from "./constants/media.ts";
import { isNonEmptyString, isPresent, isRecord } from "./guards.ts";
import type { StoredPhotoReference } from "./types/storage.ts";

const UNSAFE_PHOTO_FILE_NAME = /[/\\]|^\.{1,2}$/;

export function isSafePhotoFileName(value: unknown): value is string {
  return isNonEmptyString(value) && !UNSAFE_PHOTO_FILE_NAME.test(value);
}

function safePhotoFileName(value: unknown): string | null {
  return isSafePhotoFileName(value) ? value : null;
}

export function extensionForMime(mime: string): string {
  return PHOTO_EXTENSION[mime] ?? "jpg";
}

export function mimeForFile(fileName: string): string | null {
  const lowerName = fileName.toLowerCase();
  return PHOTO_MIME_TYPES.find((mime) =>
    lowerName.endsWith(`.${PHOTO_EXTENSION[mime]}`)
  ) ?? null;
}

export function photoFileName(value: unknown): string | null {
  const direct = safePhotoFileName(value);
  if (isPresent(direct)) return direct;
  return safePhotoFileName(isRecord(value) ? value.file : null);
}

function storedMime(value: unknown, file: string): string | null {
  if (!isRecord(value)) return mimeForFile(file);
  return isNonEmptyString(value.mime) ? value.mime : mimeForFile(file);
}

export function photoReference(value: unknown): StoredPhotoReference | null {
  const file = photoFileName(value);
  if (!isPresent(file)) return null;
  const mime = storedMime(value, file);
  if (!isPresent(mime)) return null;
  return { file, mime };
}

export function isPng(mime: string): boolean {
  return mime === MIME_PNG;
}
