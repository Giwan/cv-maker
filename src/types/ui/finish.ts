import type { ConceptFile } from "../session.ts";
import type { PhotoPort } from "../application.ts";
import type { ExportServices, FinishServices, PdfExportRun } from "./export.ts";
import type { PreviewServices } from "./preview.ts";

export interface FinishStepInput {
  concept: ConceptFile;
  preview: PreviewServices;
}

export interface FinishStepProps {
  concept: ConceptFile;
  preview: PreviewServices;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  finish?: FinishServices;
  photoPort?: PhotoPort;
  stepCount: number;
  onBack: () => void;
}

export interface FinishHeaderProps {
  title: string;
}

export interface FinishPreviewAreaProps {
  concept: ConceptFile;
  objectUrl: string;
  pageCount: number;
  photoMissing: boolean;
  onDownload: () => void;
  downloadBusy: boolean;
}

export interface PreviewChromeBarProps {
  concept: ConceptFile;
  pageCount: number;
  onDownload: () => void;
  downloadBusy: boolean;
}

export interface FinishSidebarProps {
  concept: ConceptFile;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  finish?: FinishServices;
  stepCount: number;
  pageCount: number;
}

export interface ResumeCheckCardProps {
  stepCount: number;
  pageCount: number;
}

export interface PrivacyCardProps {
  concept: ConceptFile;
  exportServices?: ExportServices;
  finish?: FinishServices;
}

export interface CheckListItemProps {
  text: string;
}

export interface OnePageCheckItemProps {
  pageCount: number;
}

export interface PrivacyErrorProps {
  error: string | null;
}

export interface PhotoMissingNoticeProps {
  photoMissing: boolean;
}

export interface ClearDetailsDialogProps {
  confirming: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface FinishReadyProps {
  objectUrl: string;
  pageCount: number;
  concept: ConceptFile;
  exportServices: ExportServices | undefined;
  exportRun: PdfExportRun;
  finish: FinishServices | undefined;
  photoMissing: boolean;
  stepCount: number;
}

export interface FinishErrorProps {
  message: string;
  onBack: () => void;
}
