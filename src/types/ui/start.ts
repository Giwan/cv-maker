import type { ConceptFile } from "../session.ts";

export interface StartPort {
  loadConcept(): Promise<ConceptFile | null>;
  clearConcept(): Promise<void>;
}

export interface StartScreenProps {
  storedConcept: ConceptFile | null;
  onNew: () => Promise<void> | void;
  onResume: () => void;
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

export interface PdfOpenButtonProps {
  label: string;
  onOpenPdf: (bytes: Uint8Array) => Promise<void>;
}
