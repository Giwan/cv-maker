import type { Clock } from "./clock.ts";
import type { PhotoInput } from "./pdf.ts";
import type { QuestionSet } from "./questions.ts";
import type { PhotoReferenceResolver } from "./resume.ts";
import type { ConceptFile } from "./session.ts";
import type { PdfExportPort } from "./storage.ts";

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
