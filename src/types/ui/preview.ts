import type { PREVIEW_STATE } from "../../constants/preview.ts";
import type { ObjectUrls, PdfRenderPort, PhotoPort } from "../application.ts";
import type { ConceptFile } from "../session.ts";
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
  onRequestClose: () => void;
}

export interface LivePreviewStatus {
  objectUrl: string | null;
  pending: boolean;
  error: string | null;
}

export interface LivePreviewUrlRef {
  current: string | null;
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
