import type { ConceptFile } from "../session.ts";

export interface PdfExportResult {
  pageCount: number;
  fileName?: string;
  path?: string;
  written?: boolean;
}

export interface PdfExportPort {
  exportPdf(concept: ConceptFile): Promise<PdfExportResult | null>;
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
  saveLabel?: string;
  onSave?: () => void;
  busy?: boolean;
  error?: string | null;
}

export interface DraftExportSnapshot {
  draftCreatedAt: string;
  answersJson: string;
}

export interface SavePickerWritable {
  write(data: Uint8Array): Promise<void>;
  close(): Promise<void>;
}

export interface SavePickerFileHandle {
  name: string;
  createWritable(): Promise<SavePickerWritable>;
}

export interface SavePickerOptions {
  suggestedName?: string;
  startIn?: string;
}

export type ShowSaveFilePicker = (
  options: SavePickerOptions,
) => Promise<SavePickerFileHandle>;
