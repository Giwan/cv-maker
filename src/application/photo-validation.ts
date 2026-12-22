import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "../constants/media.ts";
import { UI_ERROR } from "../constants/errors.ts";
import { isPresent } from "../guards.ts";
import { photoReference } from "../media.ts";
import type { UiErrorCode } from "../types/errors.ts";
import type { StoredPhotoReference } from "../types/storage.ts";

export function isAllowedPhotoMime(
  mime: string,
  accept: readonly string[] = PHOTO_MIME_TYPES,
): boolean {
  return accept.includes(mime);
}

export function allowedPhotoReference(
  value: unknown,
): StoredPhotoReference | null {
  const reference = photoReference(value);
  if (!isPresent(reference)) return null;
  return isAllowedPhotoMime(reference.mime) ? reference : null;
}

export function isWithinPhotoSize(
  byteSize: number,
  maxBytes: number = MAX_PHOTO_BYTES,
): boolean {
  return byteSize <= maxBytes;
}

export function photoMimeErrorCode(
  mime: string,
  accept: readonly string[] = PHOTO_MIME_TYPES,
): UiErrorCode | null {
  return isAllowedPhotoMime(mime, accept) ? null : UI_ERROR.photoMimeNotAllowed;
}

export function photoSizeErrorCode(
  byteSize: number,
  maxBytes: number = MAX_PHOTO_BYTES,
): UiErrorCode | null {
  return isWithinPhotoSize(byteSize, maxBytes) ? null : UI_ERROR.photoTooLarge;
}
