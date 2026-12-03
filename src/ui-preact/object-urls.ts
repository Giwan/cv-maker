import { isPresent } from "../guards.ts";
import type { ObjectUrls } from "../types/application.ts";

function objectUrlSupport(): typeof URL | null {
  const candidate = (globalThis as { URL?: typeof URL }).URL;
  return isPresent(candidate?.createObjectURL) ? candidate : null;
}

export function browserObjectUrls(): ObjectUrls | null {
  const url = objectUrlSupport();
  if (!isPresent(url)) return null;
  return {
    create: (bytes, mime) =>
      url.createObjectURL(
        new Blob([bytes as unknown as BlobPart], {
          type: mime,
        }),
      ),
    revoke: (objectUrl) => url.revokeObjectURL(objectUrl),
  };
}
