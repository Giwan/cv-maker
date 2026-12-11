import type {
  INPUT_MODE,
  QUESTION_TYPE,
  TRANSFORM,
} from "../constants/questions.ts";
import type { SCHEMA_VERSION } from "../constants/schema.ts";

export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];

export type Transform = (typeof TRANSFORM)[keyof typeof TRANSFORM];

export type QuestionInputMode = (typeof INPUT_MODE)[keyof typeof INPUT_MODE];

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
  inputMode?: QuestionInputMode;
  maxLength?: number;
  rows?: number;
  accept?: string[];
  maxBytes?: number;
  transform?: Transform;
  questions?: Question[];
}

export interface GroupQuestionOptions {
  qid: string;
  label: string;
  map: string;
  addLabel: string;
  max: number;
  questions: Question[];
  columns?: number;
}

export type QuestionSpec = Omit<Question, "map"> & { map?: string };

export interface Step {
  id: string;
  title: string;
  intro?: string;
  questions: Question[];
}

export interface QuestionSet {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  version: number;
  title: string;
  locale: string;
  updatedAt: string;
  steps: Step[];
}

export interface Concept {
  schemaVersion: typeof SCHEMA_VERSION;
  questions: { id: string; version: number };
  answers: Record<string, unknown>;
  ui: { lastStepId: string };
  meta: {
    createdAt: string;
    updatedAt: string;
    appVersion: string;
  };
}
