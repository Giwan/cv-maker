import { MIME_JPEG, MIME_PNG, PHOTO_EXTENSION } from "./constants/media.ts";

export function extensionForMime(mime: string): string {
  return PHOTO_EXTENSION[mime] ?? "jpg";
}

function isPngFile(fileName: string): boolean {
  return fileName.toLowerCase().endsWith(".png");
}

export function mimeForFile(fileName: string): string {
  return isPngFile(fileName) ? MIME_PNG : MIME_JPEG;
}

export function photoFileName(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  const file = (value as { file?: string } | null)?.file;
  return typeof file === "string" && file ? file : null;
}

export function isPng(mime: string): boolean {
  return mime === MIME_PNG;
}
