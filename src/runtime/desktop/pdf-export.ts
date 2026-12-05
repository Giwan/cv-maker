import { systemClock } from "../../clock.ts";
import { PDF_FILE_EXTENSION } from "../../constants/pdf.ts";
import { exportPdfBaseName } from "../../naming.ts";
import { exportDir, fileNameOf } from "../../paths.ts";
import { uniquePath } from "../../storage.ts";
import type { Clock } from "../../types/clock.ts";
import type { PdfExportPort, PdfWriter } from "../../types/storage.ts";

export const filePdfWriter: PdfWriter = {
  write: (path, bytes) => Deno.writeFile(path, bytes),
};

export function createDesktopPdfExportPort(
  clock: Clock = systemClock,
  writer: PdfWriter = filePdfWriter,
): PdfExportPort {
  return {
    exportPdf: async (input) => {
      const base = exportPdfBaseName(input.suggestedBaseName, clock.now());
      const path = await uniquePath(exportDir(), base, PDF_FILE_EXTENSION);
      await writer.write(path, input.bytes);
      return { fileName: fileNameOf(path), path };
    },
  };
}
