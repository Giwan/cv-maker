import { systemClock } from "../../clock.ts";
import { timestamp } from "../../naming.ts";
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
      const base = `${input.suggestedBaseName} - ${timestamp(clock.now())}`;
      const path = await uniquePath(exportDir(), base, "pdf");
      await writer.write(path, input.bytes);
      return { fileName: fileNameOf(path), path };
    },
  };
}
