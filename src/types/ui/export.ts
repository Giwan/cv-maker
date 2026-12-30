import type { RefObject } from "preact";
import type { ConceptFile } from "../session.ts";

export interface PdfExportResult {
  pageCount: number;
  fileName?: string;
  path?: string;
  written: boolean;
}

export interface PdfExportPort {
  writesBeforeReturning: boolean;
  exportPdf(concept: ConceptFile): Promise<PdfExportResult | null>;
}

export interface ExportFreshness {
  hasExportForDraft(concept: ConceptFile): boolean;
  hasCurrentExportForDraft(concept: ConceptFile): boolean;
  hasUnexportedAnswers(concept: ConceptFile): boolean;
}

export interface ExportServices extends ExportFreshness {
  port: PdfExportPort;
}

export interface FinishServices {
  clearStoredConcept: () => Promise<void>;
  onFinished: () => void;
}

export interface ConfirmDialogSaveAction {
  label: string;
  onSave(): void;
}

export interface DialogContentProps {
  title: string;
  message: string;
}

export interface DialogErrorProps {
  error?: string | null;
}

export interface DialogNoticeProps {
  notice?: string | null;
}

export interface DialogSaveProps {
  save?: ConfirmDialogSaveAction;
  busy?: boolean;
}

export interface DialogChoices extends DialogSaveProps {
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export type DialogFeedbackProps = DialogErrorProps & DialogNoticeProps;

export type ConfirmDialogProps =
  & DialogContentProps
  & DialogFeedbackProps
  & DialogChoices;

export interface DialogActionsProps extends DialogChoices {
  cancelRef?: RefObject<HTMLButtonElement>;
}

export interface PdfExportRun {
  status: string | null;
  error: string | null;
  succeeded: boolean;
  busy: boolean;
  startExport(): Promise<PdfExportResult | null>;
}

export interface ExportStatusProps {
  status?: string | null;
  succeeded: boolean;
}

export interface ExportSavedBannerProps {
  status: string;
}

export interface FinishCheckHintProps {
  visible: boolean;
}

export interface ExportErrorNoticeProps {
  error?: string | null;
}

export interface ExportFeedbackProps {
  exportRun: PdfExportRun;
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
