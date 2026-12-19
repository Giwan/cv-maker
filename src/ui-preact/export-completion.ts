import type { ExportServices, PdfExportResult } from "../types/ui/export.ts";

export function isCompletedPdfSave(result: PdfExportResult): boolean {
  return result.written;
}

export function exportWritesBeforeReturning(
  exportServices: ExportServices | undefined,
): boolean {
  return exportServices?.port.writesBeforeReturning ?? false;
}
