import {
  clearConcept,
  type ConceptFile,
  deletePhoto,
  exportQuestions,
  exportSession,
  finishSession,
  importQuestions,
  type ImportSummary,
  type LoadedState,
  loadPhoto,
  loadState,
  type RenderedPdf,
  renderSession,
  saveConcept,
  savePhoto,
  saveQuestions,
  type SessionResult,
} from "./session.ts";
import type { BrowserWindow } from "./desktop.ts";
import type { QuestionSet } from "./questions.ts";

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

export function createHandlers(): Handlers {
  return {
    loadState: () => loadState(),
    saveConcept: async (concept) => {
      await saveConcept(concept);
      return { ok: true };
    },
    clearConcept: async () => {
      await clearConcept();
      return { ok: true };
    },
    renderPdf: (concept) => renderSession(concept),
    exportSession: (concept) => exportSession(concept),
    finishSession: (concept) => finishSession(concept),
    savePhoto: (input) => savePhoto(input.bytes, input.mime),
    loadPhoto: (file) => loadPhoto(file),
    deletePhoto: async (file) => {
      await deletePhoto(file);
      return { ok: true };
    },
    saveQuestions: async (questions) => {
      await saveQuestions(questions);
      return { ok: true };
    },
    exportQuestions: () => exportQuestions(),
    importQuestions: (json) => importQuestions(json),
  };
}

export function registerBindings(
  win: BrowserWindow,
  handlers: Handlers,
): void {
  for (const [name, handler] of Object.entries(handlers)) {
    win.bind(name, handler as (...args: never[]) => unknown);
  }
}
