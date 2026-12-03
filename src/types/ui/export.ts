import type { ConceptFile } from "../session.ts";

export interface PdfExportResult {
  pageCount: number;
  fileName?: string;
  path?: string;
}

export interface PdfExportPort {
  exportPdf(concept: ConceptFile): Promise<PdfExportResult>;
}

export interface ExportServices {
  port: PdfExportPort;
}

export interface FinishServices {
  clearStoredConcept: () => Promise<void>;
  onFinished: () => void;
}

export interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}
