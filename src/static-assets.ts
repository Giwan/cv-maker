import {
  CONTENT_TYPE,
  STATIC_CONTENT_TYPES,
} from "./constants/static-assets.ts";

export function extensionOf(path: string): string {
  const index = path.lastIndexOf(".");
  return index < 0 ? "" : path.slice(index);
}

export function contentTypeForPath(
  path: string,
  contentTypes: Record<string, string> = STATIC_CONTENT_TYPES,
): string | null {
  return contentTypes[extensionOf(path)] ?? null;
}

export function staticContentTypeForPath(path: string): string {
  return contentTypeForPath(path) ?? CONTENT_TYPE.unknown;
}
