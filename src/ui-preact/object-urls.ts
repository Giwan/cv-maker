import type { RefObject } from "preact";
import { isPresent } from "../guards.ts";
import type { ObjectUrls } from "../types/application.ts";

function objectUrlSupport(): typeof URL | null {
  const candidate = (globalThis as { URL?: typeof URL }).URL;
  return isPresent(candidate?.createObjectURL) ? candidate : null;
}

export function releaseHeldObjectUrl(
  urls: ObjectUrls,
  holder: RefObject<string>,
): void {
  const url = holder.current;
  holder.current = null;
  if (isPresent(url)) urls.revoke(url);
}

export function adoptHeldObjectUrl(
  urls: ObjectUrls,
  holder: RefObject<string>,
  next: string,
): void {
  releaseHeldObjectUrl(urls, holder);
  holder.current = next;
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
