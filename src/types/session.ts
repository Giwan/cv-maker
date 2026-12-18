import type { CV_EXPORT_KIND } from "../constants/pdf.ts";
import type { QUESTION_EXPORT_KIND } from "../constants/questions.ts";
import type { SCHEMA_VERSION } from "../constants/schema.ts";
import type { PhotoInput } from "./pdf.ts";
import type { Concept, QuestionSet } from "./questions.ts";

export type ConceptFile = Concept;

export interface LoadedState {
  questions: QuestionSet;
  concept: ConceptFile | null;
  appVersion: string;
}

export interface QuestionDiff {
  added: string[];
  removed: string[];
  changed: string[];
}

export interface ImportSummary extends QuestionDiff {
  questions: QuestionSet;
}

export interface SessionResult {
  path: string;
  pageCount: number;
}

export interface RenderedPdf {
  bytes: Uint8Array;
  pageCount: number;
}

export interface QuestionExport {
  kind: typeof QUESTION_EXPORT_KIND;
  schemaVersion: typeof SCHEMA_VERSION;
  exportedAt: string;
  source: { app: string; appVersion: string };
  questions: QuestionSet;
}

export interface CvExport {
  kind: typeof CV_EXPORT_KIND;
  schemaVersion: typeof SCHEMA_VERSION;
  exportedAt: string;
  source: { app: string; appVersion: string };
  concept: ConceptFile;
}

export interface ImportedCv {
  concept: ConceptFile;
}

export interface DecodedCvPdf {
  concept: ConceptFile;
  photo: PhotoInput | null;
}
