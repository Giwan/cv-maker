import {
  MAX_PHOTO_BYTES,
  PHOTO_MIME_ERROR,
  PHOTO_MIME_TYPES,
  PHOTO_SIZE_ERROR,
} from "../constants/media.ts";

export function photoMimeError(
  mime: string,
  accept: string[] = PHOTO_MIME_TYPES,
): string | null {
  return accept.includes(mime) ? null : PHOTO_MIME_ERROR;
}

export function photoSizeError(
  byteSize: number,
  maxBytes: number = MAX_PHOTO_BYTES,
): string | null {
  return byteSize > maxBytes ? PHOTO_SIZE_ERROR : null;
}
