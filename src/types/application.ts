import type { Clock } from "./clock.ts";
import type { PhotoInput } from "./pdf.ts";
import type { QuestionSet } from "./questions.ts";
import type { PhotoReferenceResolver } from "./resume.ts";
import type { ConceptFile, RenderedPdf } from "./session.ts";
import type { PdfExportPort, StoredPhotoReference } from "./storage.ts";

export interface SessionSnapshot {
  revision: number;
  questions: QuestionSet;
  concept: ConceptFile | null;
  stepIndex: number;
}

export type SessionListener = (snapshot: SessionSnapshot) => void;

export interface SessionController {
  snapshot(): SessionSnapshot;
  subscribe(listener: SessionListener): () => void;
  startNewConcept(): void;
  adoptConcept(concept: ConceptFile): void;
  clearConcept(): void;
  setAnswer(qid: string, value: unknown): void;
  removeAnswer(qid: string): void;
  goToStep(stepIndex: number): void;
}

export interface SessionControllerOptions {
  questions: QuestionSet;
  appVersion: string;
  clock?: Clock;
  initialConcept?: ConceptFile | null;
}

export interface ConceptSavePort {
  save(concept: ConceptFile): Promise<void>;
}

export interface TimeoutScheduler {
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface SaveCoordinatorOptions {
  controller: SessionController;
  savePort: ConceptSavePort;
  debounceMs?: number;
  scheduler?: TimeoutScheduler;
  onSaved?: () => void;
  onError?: (error: unknown) => void;
}

export interface SaveCoordinator {
  saveNow(): Promise<void>;
  cancelPending(): void;
  dispose(): void;
}

export interface ExportConceptPdfInput {
  concept: ConceptFile;
  questions: QuestionSet;
  destination: PdfExportPort;
  photo?: PhotoInput;
  clock?: Clock;
  resolvePhotoReference?: PhotoReferenceResolver;
}

export interface ExportedConceptPdf {
  fileName: string;
  pageCount: number;
  path?: string;
}

export interface DesktopExportedConceptPdf extends ExportedConceptPdf {
  path: string;
}

export interface PhotoPort {
  save(input: PhotoInput): Promise<StoredPhotoReference>;
  remove(file: string): Promise<void>;
  read(file: string): Promise<Uint8Array | null>;
}

export type PhotoTranscoder = (input: PhotoInput) => Promise<PhotoInput>;

export interface BrowserPhotoPort extends PhotoPort {
  seed(file: string, input: PhotoInput): void;
  clear(): void;
}

export interface PdfRenderPort {
  render(concept: ConceptFile): Promise<RenderedPdf>;
}

export interface ObjectUrls {
  create(bytes: Uint8Array, mime: string): string;
  revoke(url: string): void;
}

export interface PdfImportOptions {
  photoPort?: PhotoPort | null;
  clock?: Clock;
}
