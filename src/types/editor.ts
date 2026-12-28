import type { Question, QuestionSet, Step } from "./questions.ts";
import type { ImportSummary } from "./session.ts";
import type { Locale } from "./locale.ts";

export interface QuestionLocation {
  stepIndex: number;
  questionPath: number[];
}

export interface EditorQuestionKeyNode {
  key: string;
  children: EditorQuestionKeyNode[];
}

export interface QuestionEditorPort {
  loadQuestions(): Promise<QuestionSet>;
  saveQuestions(questions: QuestionSet): Promise<void>;
  exportQuestions(locale: Locale): Promise<{ path: string }>;
  importQuestions(json: string): Promise<ImportSummary>;
}

export interface QuestionEditorControllerOptions {
  newStepTitle(canonical: Locale): string;
}

export interface QuestionEditorController {
  snapshot(): QuestionSet;
  revision(): number;
  stepKey(stepIndex: number): string;
  questionKey(location: QuestionLocation): string;
  subscribe(listener: () => void): () => void;
  replace(next: QuestionSet): void;
  updateQuestion(
    location: QuestionLocation,
    update: (question: Question) => void,
  ): void;
  updateStep(stepIndex: number, update: (step: Step) => void): void;
  updateSet(update: (set: QuestionSet) => void): void;
  changeQuestionType(location: QuestionLocation, type: Question["type"]): void;
  addStep(): void;
  removeStep(stepIndex: number): void;
  addQuestion(stepIndex: number, parentPath?: number[]): void;
  removeQuestion(location: QuestionLocation): void;
  prepareSave(now: Date): void;
}
