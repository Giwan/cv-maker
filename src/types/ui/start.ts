import type { StoredDraftSummary } from "../browser-storage.ts";
import type { ConceptFile, DecodedCvPdf } from "../session.ts";
import type { UnknownSetQuestionCompatibility } from "../question-compatibility.ts";
import type { TextButtonVariant } from "./fields.ts";

export interface StartPort {
  loadConcept(): Promise<ConceptFile | null>;
  clearConcept(): Promise<void>;
}

export interface StartScreenProps {
  storedConcept: ConceptFile | null;
  storedDrafts?: StoredDraftSummary[];
  readOnly?: boolean;
  siteHref?: string;
  webRuntime?: boolean;
  stepCount?: number;
  onNew: () => Promise<void> | void;
  onResume: (draftId?: string) => Promise<void> | void;
  onDiscardDraft?: (draftId: string) => Promise<void>;
  onTakeOver?: () => Promise<boolean>;
  onOpenPdf: (bytes: Uint8Array) => Promise<void>;
}

export interface BootErrorScreenProps {
  message: string;
  onRetry: () => void;
}

export interface DoneScreenProps {
  onNew: () => Promise<void> | void;
  onOpenPdf: (bytes: Uint8Array) => Promise<void>;
}

export interface PendingPdfImport {
  decoded: DecodedCvPdf;
  compatibility: UnknownSetQuestionCompatibility;
}

export interface PdfOpenButtonProps {
  label: string;
  variant?: TextButtonVariant;
  iconPath?: string;
  onOpenPdf: (bytes: Uint8Array) => Promise<void>;
}
