import type { TemplateId } from "./template.ts";
import type { Clock } from "./clock.ts";
import type { Locale } from "./locale.ts";
import type { PhotoInput } from "./pdf.ts";
import type { ResolvedQuestionSet } from "./questions.ts";
import type { QuestionSet } from "./questions.ts";
import type { PhotoReferenceResolver } from "./resume.ts";
import type { ConceptFile, RenderedPdf } from "./session.ts";
import type {
  PdfExportPort,
  PdfWriter,
  StoredPhotoReference,
} from "./storage.ts";
import type { PdfSaveTargetChooser } from "./save-dialog.ts";

export interface SessionSnapshot {
  revision: number;
  questions: ResolvedQuestionSet;
  locale: Locale;
  questionLocale: Locale;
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
  setLocale(locale: Locale): void;
  setTemplate(templateId: TemplateId): void;
  setPhotoHidden(hidden: boolean): void;
}

export interface SessionControllerOptions {
  questions: QuestionSet;
  appVersion: string;
  locale?: Locale;
  clock?: Clock;
  initialConcept?: ConceptFile | null;
}

export interface ConceptSavePort {
  save(concept: ConceptFile): Promise<void>;
  hasPersistentDraft?(concept: ConceptFile): boolean;
}

export interface TimeoutScheduler {
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface SaveHistory {
  draftCreatedAt: string | null;
  hasPersistentAnswers: boolean;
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

export interface RenderConceptPdfInput {
  concept: ConceptFile;
  questions: ResolvedQuestionSet;
  photo?: PhotoInput;
  clock?: Clock;
  resolvePhotoReference?: PhotoReferenceResolver;
  locale?: Locale;
}

export interface ExportConceptPdfInput extends RenderConceptPdfInput {
  locale: Locale;
  destination: PdfExportPort;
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

export type ImageBitmapDecoder = (blob: Blob) => Promise<ImageBitmap>;

export interface ImageBitmapDecoderHost {
  createImageBitmap?: ImageBitmapDecoder;
}

export interface BrowserPhotoPort extends PhotoPort {
  seed(file: string, input: PhotoInput): void;
  clear(): void;
}

export interface PdfRenderView {
  questions: ResolvedQuestionSet;
  locale: Locale;
}

export type PdfRenderViewProvider = () => PdfRenderView;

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

export interface RenderSessionOptions {
  questions?: QuestionSet;
  locale?: Locale;
  clock?: Clock;
}

export interface DesktopSessionOptions extends RenderSessionOptions {
  writer?: PdfWriter;
  chooseTarget?: PdfSaveTargetChooser;
}
