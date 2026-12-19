import { useState } from "preact/hooks";
import { errorText } from "../locales.ts";
import { isPresent, orElse } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import type { UiStrings } from "../types/locale.ts";
import type { ConceptFile } from "../types/session.ts";
import type {
  ExportServices,
  PdfExportResult,
  PdfExportRun,
} from "../types/ui/export.ts";
import { useMounted } from "./use-mounted.ts";

function exportResultText(
  result: PdfExportResult,
  strings: UiStrings,
): string {
  if (isPresent(result.path)) {
    return strings.preview.exportSuccessText(result.path);
  }
  if (result.written) {
    return strings.preview.exportSuccessText(orElse(result.fileName, ""));
  }
  return strings.preview.exportDownloadStartedText(orElse(result.fileName, ""));
}

export function usePdfExport(
  concept: ConceptFile | null | undefined,
  exportServices: ExportServices | undefined,
): PdfExportRun {
  const strings = useStrings();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);
  const [busy, setBusy] = useState(false);

  const mounted = useMounted();

  const startExport = async (): Promise<PdfExportResult | null> => {
    if (!isPresent(concept) || !isPresent(exportServices)) return null;
    setBusy(true);
    setError(null);
    setStatus(null);
    setSucceeded(false);
    try {
      const result = await exportServices.port.exportPdf(concept);
      if (!isPresent(result)) {
        if (mounted.current) setStatus(strings.finish.exportCancelledText);
        return null;
      }
      if (mounted.current) {
        setStatus(exportResultText(result, strings));
        setSucceeded(true);
      }
      return result;
    } catch (cause) {
      if (mounted.current) {
        setError(strings.preview.exportFailedText(errorText(cause, strings)));
      }
      return null;
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  return { status, error, succeeded, busy, startExport };
}
