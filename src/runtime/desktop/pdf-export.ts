import { systemClock } from "../../clock.ts";
import { exportPdfBaseName, pdfFileName } from "../../naming.ts";
import { fileNameOf } from "../../paths.ts";
import type { Clock } from "../../types/clock.ts";
import type { PdfSaveTargetChooser } from "../../types/save-dialog.ts";
import type { PdfExportPort, PdfWriter } from "../../types/storage.ts";

export const filePdfWriter: PdfWriter = {
  write: (path, bytes) => Deno.writeFile(path, bytes),
};

export function createDesktopPdfExportPort(
  clock: Clock = systemClock,
  writer: PdfWriter = filePdfWriter,
  chooseTarget: PdfSaveTargetChooser,
): PdfExportPort {
  return {
    exportPdf: async (input) => {
      const base = exportPdfBaseName(input.suggestedBaseName, clock.now());
      const path = await chooseTarget(pdfFileName(base));
      if (path === null) return null;
      await writer.write(path, input.bytes);
      return { fileName: fileNameOf(path), path };
    },
  };
}
