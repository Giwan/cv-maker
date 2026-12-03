export interface ValidationError {
  path: string;
  message: string;
}

export interface QuestionContext {
  question: Record<string, unknown>;
  path: string;
  errors: ValidationError[];
}
