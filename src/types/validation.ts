import type { VALIDATION_ERROR } from "../constants/validation.ts";
import type { Locale } from "./locale.ts";

export type ValidationErrorCode =
  (typeof VALIDATION_ERROR)[keyof typeof VALIDATION_ERROR];

export interface ValidationErrorParams {
  readonly expected?: number;
  readonly qid?: string;
  readonly type?: string;
}

export interface ValidationError {
  path: string;
  code: ValidationErrorCode;
  params?: ValidationErrorParams;
}

export interface QuestionContext {
  question: Record<string, unknown>;
  path: string;
  errors: ValidationError[];
  canonical: Locale;
}
