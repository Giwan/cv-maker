import type { QuestionSet } from "./questions.ts";
import type {
  ConceptFile,
  ImportSummary,
  LoadedState,
  RenderedPdf,
  SessionResult,
} from "./session.ts";

/**
 * Eén contract voor beide transports: de webview ziet deze functies als
 * `bindings.<naam>()` (desktop) of via `POST /api` (browser-dev). Dezelfde
 * handlers, dus geen dubbele logica.
 */
export interface Handlers {
  loadState(): Promise<LoadedState>;
  saveConcept(concept: ConceptFile): Promise<{ ok: true }>;
  clearConcept(): Promise<{ ok: true }>;
  renderPdf(concept: ConceptFile): Promise<RenderedPdf>;
  exportSession(concept: ConceptFile): Promise<SessionResult>;
  finishSession(concept: ConceptFile): Promise<SessionResult>;
  savePhoto(
    input: { bytes: Uint8Array; mime: string },
  ): Promise<{ file: string; mime: string }>;
  loadPhoto(file: string): Promise<Uint8Array | null>;
  deletePhoto(file: string): Promise<{ ok: true }>;
  saveQuestions(questions: QuestionSet): Promise<{ ok: true }>;
  exportQuestions(): Promise<{ path: string }>;
  importQuestions(json: string): Promise<ImportSummary>;
}
