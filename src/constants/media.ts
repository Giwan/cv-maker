export const MIME_JPEG = "image/jpeg";
export const MIME_PNG = "image/png";
export const MIME_JSON = "application/json";
export const JSON_ACCEPT = `${MIME_JSON},.json`;
export const MIME_PDF = "application/pdf";

export const PHOTO_MIME_TYPES = [MIME_JPEG, MIME_PNG];

export const MAX_PHOTO_BYTES = 5_000_000;

export const MAX_PHOTO_DIMENSION = 512;

export const PHOTO_JPEG_QUALITY = 0.85;

export const PHOTO_REFERENCE_SCHEME = "cv-photo:";

export const PHOTO_EXTENSION: Record<string, string> = {
  [MIME_JPEG]: "jpg",
  [MIME_PNG]: "png",
};
