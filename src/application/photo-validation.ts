import {
  MAX_PHOTO_BYTES,
  PHOTO_MIME_ERROR,
  PHOTO_MIME_TYPES,
  PHOTO_SIZE_ERROR,
} from "../constants/media.ts";

export function isAllowedPhotoMime(
  mime: string,
  accept: readonly string[] = PHOTO_MIME_TYPES,
): boolean {
  return accept.includes(mime);
}

export function isWithinPhotoSize(
  byteSize: number,
  maxBytes: number = MAX_PHOTO_BYTES,
): boolean {
  return byteSize <= maxBytes;
}

export function photoMimeError(
  mime: string,
  accept: readonly string[] = PHOTO_MIME_TYPES,
): string | null {
  return isAllowedPhotoMime(mime, accept) ? null : PHOTO_MIME_ERROR;
}

export function photoSizeError(
  byteSize: number,
  maxBytes: number = MAX_PHOTO_BYTES,
): string | null {
  return isWithinPhotoSize(byteSize, maxBytes) ? null : PHOTO_SIZE_ERROR;
}
