/**
 * Vraag- en antwoordmodellen van de wizard. Het contract staat in
 * `docs/Datamodel CV-maker.md`.
 */

export type QuestionType =
  | "text"
  | "textarea"
  | "radio"
  | "select"
  | "year"
  | "date"
  | "picklist"
  | "period"
  | "photo"
  | "rating"
  | "group";

export interface Question {
  qid: string;
  type: QuestionType;
  label: string;
  help?: string;
  placeholder?: string;
  required?: boolean;
  map?: string;
  options?: string[];
  allowCustom?: boolean;
  repeatable?: boolean;
  min?: number;
  max?: number;
  addLabel?: string;
  columns?: number;
  inputMode?: "text" | "tel" | "email" | "url";
  maxLength?: number;
  rows?: number;
  accept?: string[];
  maxBytes?: number;
  transform?: "lines" | "skills";
  questions?: Question[];
}

export interface Step {
  id: string;
  title: string;
  intro?: string;
  questions: Question[];
}

export interface QuestionSet {
  schemaVersion: 1;
  id: string;
  version: number;
  title: string;
  locale: string;
  updatedAt: string;
  steps: Step[];
}

/** Sessiestatus zoals opgeslagen in `.concept.json` (Datamodel §4). */
export interface Concept {
  schemaVersion: 1;
  questions: { id: string; version: number };
  answers: Record<string, unknown>;
  ui: { lastStepId: string };
  meta: {
    createdAt: string;
    updatedAt: string;
    appVersion: string;
  };
}
