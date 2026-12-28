import type { RefObject } from "preact";
import type { Dispatch, StateUpdater } from "preact/hooks";
import type { PREVIEW_STATE } from "../../constants/preview.ts";
import type {
  ObjectUrls,
  PdfRenderPort,
  PhotoPort,
  TimeoutScheduler,
} from "../application.ts";
import type { ConceptFile } from "../session.ts";
import type { UiStrings } from "../locale.ts";
import type { ExportServices, FinishServices, PdfExportRun } from "./export.ts";
import type { PreviewPanel } from "./panels.ts";

export interface PreviewServices {
  port: PdfRenderPort;
  urls: ObjectUrls;
}

export interface PreviewScreenProps {
  concept: ConceptFile;
  preview: PreviewServices;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  finish?: FinishServices;
  photoPort?: PhotoPort;
  onBack: () => void;
}

export interface LivePreviewRailProps {
  concept: ConceptFile | null;
  preview: PreviewServices;
  open: boolean;
  wide: boolean;
  panelRef: RefObject<HTMLElement>;
  closeRef: RefObject<HTMLButtonElement>;
  onRequestClose: () => void;
  panelKeyDown: PreviewPanel["panelKeyDown"];
}

export interface PreviewOverlayInput {
  open: boolean;
  wide: boolean;
}

export interface PreviewRailWidthBounds {
  min: number;
  max: number;
}

export interface PreviewRailWidthInput {
  preferred: number | null;
  viewportWidth: number;
}

export interface PreviewRailDrag {
  startClientX: number;
  startWidth: number;
}

export interface ActivePreviewRailDrag extends PreviewRailDrag {
  moveResize: (event: PointerEvent) => void;
  endResize: () => void;
}

export interface PreviewRailSize {
  width: number;
  bounds: PreviewRailWidthBounds;
  separatorRef: RefObject<HTMLDivElement>;
  beginResize: (event: PointerEvent) => void;
  resizeKeyDown: (event: KeyboardEvent) => void;
}

export interface PreviewRailSeparatorProps {
  size: PreviewRailSize;
  label: string;
  visible: boolean;
}

export interface LivePreviewStatus {
  objectUrl: string | null;
  pending: boolean;
  error: string | null;
}

export type LivePreviewWithError = LivePreviewStatus & {
  objectUrl: string;
  error: string;
};

export interface LivePreviewStatusProps {
  status: LivePreviewStatus;
}

export type LivePreviewStatusSetter = Dispatch<
  StateUpdater<LivePreviewStatus>
>;

export interface LivePreviewStatusOptions {
  active: boolean;
  concept: ConceptFile | null;
  preview: PreviewServices;
  strings: UiStrings;
  scheduler?: TimeoutScheduler;
}

export interface LivePreviewRenderContext {
  concept: ConceptFile;
  preview: PreviewServices;
  strings: () => UiStrings;
  objectUrlRef: RefObject<string>;
  setStatus: LivePreviewStatusSetter;
  scheduler?: TimeoutScheduler;
}

export type PreviewRenderState =
  | { kind: typeof PREVIEW_STATE.rendering }
  | {
    kind: typeof PREVIEW_STATE.ready;
    objectUrl: string;
    pageCount: number;
  }
  | { kind: typeof PREVIEW_STATE.failed; message: string };

export interface PageNoticeProps {
  pageCount: number;
}

export interface PreviewErrorProps {
  message: string;
  onBack: () => void;
}

export interface ExportStatusProps {
  status?: string | null;
  succeeded: boolean;
}

export interface FinishCheckHintProps {
  visible: boolean;
}

export interface FinishHintProps {
  hint?: string | null;
}

export interface FinishErrorNoticeProps {
  error?: string | null;
}

export interface FinishConfirmDialogProps {
  confirming: boolean;
  onConfirm(): void;
  onCancel(): void;
}

export interface FinishControlProps {
  finish?: FinishServices;
  concept: ConceptFile;
  exportServices?: ExportServices;
}

export interface ExportActionProps {
  exportServices?: ExportServices;
  busy: boolean;
  onExport(): void;
}

export interface ExportErrorNoticeProps {
  error?: string | null;
}

export interface PreviewActionBarProps {
  concept: ConceptFile;
  exportServices?: ExportServices;
  finish?: FinishServices;
  exportRun: PdfExportRun;
  onBack: () => void;
}

export interface PreviewReadyProps {
  objectUrl: string;
  pageCount: number;
  concept: ConceptFile;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  finish?: FinishServices;
  photoMissing: boolean;
  onBack: () => void;
}

export interface PhotoMissingNoticeProps {
  visible: boolean;
}
