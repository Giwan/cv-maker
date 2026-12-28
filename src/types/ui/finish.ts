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
  onEditDetails: () => void;
}

export interface FinishHeaderProps {
  title: string;
  subtitle: string;
}

export interface FinishPreviewAreaProps {
  objectUrl: string;
  pageCount: number;
  photoMissing: boolean;
}

export interface FinishSidebarProps {
  concept: ConceptFile;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  finish?: FinishServices;
  stepCount: number;
  pageCount: number;
  onEditDetails: () => void;
}

export interface ExportCardProps {
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
}

export interface ResumeCheckCardProps {
  stepCount: number;
  pageCount: number;
  onEditDetails: () => void;
}

export interface PrivacyCardProps {
  concept: ConceptFile;
  exportServices?: ExportServices;
  finish?: FinishServices;
}
