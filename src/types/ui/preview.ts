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
import type { ExportServices, FinishServices } from "./export.ts";

export interface PreviewServices {
  port: PdfRenderPort;
  urls: ObjectUrls;
}

export interface PreviewScreenProps {
  concept: ConceptFile;
  preview: PreviewServices;
  exportServices?: ExportServices;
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
}

export interface PreviewOverlayInput {
  open: boolean;
  wide: boolean;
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
