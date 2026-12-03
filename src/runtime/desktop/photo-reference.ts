import { photoPath } from "../../paths.ts";
import { isWindows } from "../../platform.ts";
import type { PhotoReferenceResolution } from "../../types/resume.ts";

function fileUri(path: string): string {
  if (isWindows()) {
    return `file:///${path.replace(/\\/g, "/")}`;
  }
  return `file://${path}`;
}

export function desktopPhotoReference(file: string): PhotoReferenceResolution {
  const path = photoPath(file);
  return { image: fileUri(path), path };
}
