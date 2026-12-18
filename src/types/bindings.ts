import type { Locale } from "./locale.ts";
import type { PhotoInput } from "./pdf.ts";
import type { QuestionSet } from "./questions.ts";
import type {
  ConceptFile,
  ImportedCv,
  ImportSummary,
  LoadedState,
  RenderedPdf,
  SessionResult,
} from "./session.ts";
import type { StoredPhotoReference } from "./storage.ts";

export interface Handlers {
  loadState(): Promise<LoadedState>;
  saveConcept(concept: ConceptFile): Promise<{ ok: true }>;
  clearConcept(): Promise<{ ok: true }>;
  renderPdf(concept: ConceptFile, locale?: Locale): Promise<RenderedPdf>;
  exportSession(
    concept: ConceptFile,
    locale?: Locale,
  ): Promise<SessionResult | null>;
  finishSession(
    concept: ConceptFile,
    locale?: Locale,
  ): Promise<SessionResult | null>;
  savePhoto(input: PhotoInput): Promise<StoredPhotoReference>;
  loadPhoto(file: string): Promise<Uint8Array | null>;
  deletePhoto(file: string): Promise<{ ok: true }>;
  saveQuestions(questions: QuestionSet): Promise<{ ok: true }>;
  exportQuestions(locale?: Locale): Promise<{ path: string }>;
  importQuestions(json: string): Promise<ImportSummary>;
  importCv(bytes: Uint8Array): Promise<ImportedCv>;
}
