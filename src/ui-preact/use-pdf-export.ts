import { useState } from "preact/hooks";
import { FINISH_COPY } from "../constants/finish.ts";
import {
  exportDownloadStartedText,
  exportFailedText,
  exportSuccessText,
} from "../constants/preview.ts";
import { isError, isPresent } from "../guards.ts";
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

export function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

function exportResultText(result: PdfExportResult): string {
  if (isPresent(result.path)) return exportSuccessText(result.path);
  if (result.written) return exportSuccessText(result.fileName ?? "");
  return exportDownloadStartedText(result.fileName ?? "");
}

export function usePdfExport(
  concept: ConceptFile | null | undefined,
  exportServices: ExportServices | undefined,
) {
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
        setStatus(FINISH_COPY.exportCancelledText);
        return false;
      }
      registerSuccessfulExport(concept);
      setStatus(exportResultText(result));
      setSucceeded(true);
      return true;
    } catch (cause) {
      setError(exportFailedText(errorMessage(cause)));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { status, error, succeeded, busy, startExport };
}
