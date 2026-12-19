import { systemClock } from "./clock.ts";
import { PDF_FILE_EXTENSION } from "./constants/pdf.ts";
import { orElse } from "./guards.ts";

const MAX_FILE_NAME_LENGTH = 80;

export function safeFileName(value: unknown): string {
  const name = String(orElse(value, "")).trim() || "CV";
  return name.replace(/[\\/:*?"<>|]/g, "-").slice(0, MAX_FILE_NAME_LENGTH);
}

export function timestamp(now = systemClock.now()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${
    pad(now.getDate())
  } ${pad(now.getHours())}${pad(now.getMinutes())}`;
}

export function exportPdfBaseName(
  suggestedBaseName: string,
  now = systemClock.now(),
): string {
  return `${suggestedBaseName} - ${timestamp(now)}`;
}

export function pdfFileName(baseName: string): string {
  return `${baseName}.${PDF_FILE_EXTENSION}`;
}
