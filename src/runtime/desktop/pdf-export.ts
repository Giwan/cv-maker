import { pdfFileName } from "../../naming.ts";
import { fileNameOf } from "../../paths.ts";
import type { PdfSaveTargetChooser } from "../../types/save-dialog.ts";
import type { PdfExportPort, PdfWriter } from "../../types/storage.ts";

export const filePdfWriter: PdfWriter = {
  write: (path, bytes) => Deno.writeFile(path, bytes),
};

export function createDesktopPdfExportPort(
  writer: PdfWriter = filePdfWriter,
  chooseTarget: PdfSaveTargetChooser,
): PdfExportPort {
  return {
    exportPdf: async (input) => {
      const path = await chooseTarget(pdfFileName(input.suggestedBaseName));
      if (path === null) return null;
      await writer.write(path, input.bytes);
      return { fileName: fileNameOf(path), path };
    },
  };
}
