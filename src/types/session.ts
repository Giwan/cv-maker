import type { Concept, QuestionSet } from "./questions.ts";

/** Een concept dat nog niet is afgerond. */
export type ConceptFile = Concept;

/** Alles wat de UI bij het opstarten nodig heeft. */
export interface LoadedState {
  questions: QuestionSet;
  concept: ConceptFile | null;
  exportDirectory: string;
  appVersion: string;
}

/** Samenvatting van een geïmporteerd vragenbestand. */
export interface ImportSummary {
  questions: QuestionSet;
  added: string[];
  removed: string[];
  changed: string[];
}

/** Resultaat van een export: waar staat het bestand en hoeveel pagina's. */
export interface SessionResult {
  path: string;
  pageCount: number;
}

/** Een gerenderde PDF, nog niet weggeschreven. */
export interface RenderedPdf {
  bytes: Uint8Array;
  pageCount: number;
}

/** De envelop rond een export van het vragenbestand. */
export interface QuestionExport {
  kind: "cv-maker-questions";
  schemaVersion: 1;
  exportedAt: string;
  source: { app: string; appVersion: string };
  questions: QuestionSet;
}
