import { useState } from "preact/hooks";
import { errorText } from "../locales.ts";
import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import type { UiStrings } from "../types/locale.ts";
import type { ConceptFile } from "../types/session.ts";
import type {
  DraftExportSnapshot,
  ExportServices,
  PdfExportResult,
} from "../types/ui/export.ts";

let lastExportSnapshot: DraftExportSnapshot | null = null;

function answersJson(concept: ConceptFile): string {
  return JSON.stringify(concept.answers);
}

function registerSuccessfulExport(concept: ConceptFile): void {
  lastExportSnapshot = {
    draftCreatedAt: concept.meta.createdAt,
    answersJson: answersJson(concept),
  };
}

export function hasExportForDraft(concept: ConceptFile): boolean {
  return isPresent(lastExportSnapshot) &&
    lastExportSnapshot.draftCreatedAt === concept.meta.createdAt;
}

export function hasCurrentExportForDraft(concept: ConceptFile): boolean {
  return hasExportForDraft(concept) &&
    lastExportSnapshot?.answersJson === answersJson(concept);
}

function exportResultText(
  result: PdfExportResult,
  strings: UiStrings,
): string {
  if (isPresent(result.path)) {
    return strings.preview.exportSuccessText(result.path);
  }
  if (result.written) {
    return strings.preview.exportSuccessText(result.fileName ?? "");
  }
  return strings.preview.exportDownloadStartedText(result.fileName ?? "");
}

export function usePdfExport(
  concept: ConceptFile | null | undefined,
  exportServices: ExportServices | undefined,
) {
  const strings = useStrings();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);
  const [busy, setBusy] = useState(false);

  const startExport = async (): Promise<boolean> => {
    if (!isPresent(concept) || !isPresent(exportServices)) return false;
    setBusy(true);
    setError(null);
    setStatus(null);
    setSucceeded(false);
    try {
      const result = await exportServices.port.exportPdf(concept);
      if (!isPresent(result)) {
        setStatus(strings.finish.exportCancelledText);
        return false;
      }
      registerSuccessfulExport(concept);
      setStatus(exportResultText(result, strings));
      setSucceeded(true);
      return true;
    } catch (cause) {
      setError(strings.preview.exportFailedText(errorText(cause, strings)));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { status, error, succeeded, busy, startExport };
}
