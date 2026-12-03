import { PHOTO_REFERENCE_SCHEME } from "./constants/media.ts";
import type { PhotoReferenceResolution } from "./types/resume.ts";

export function portablePhotoReference(file: string): PhotoReferenceResolution {
  const reference = `${PHOTO_REFERENCE_SCHEME}${file}`;
  return { image: reference, path: reference };
}
