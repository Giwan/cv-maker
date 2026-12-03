import type { SessionController } from "../application.ts";
import type { Question, Step } from "../questions.ts";
import type { SetAnswer } from "./fields.ts";

export interface WizardStepProps {
  step: Step;
  answers: Record<string, unknown>;
  onAnswer: SetAnswer;
}

export interface QuestionCardProps {
  question: Question;
  answers: Record<string, unknown>;
  onAnswer: SetAnswer;
}

export interface StepHeaderProps {
  title: string;
  intro?: string;
}

export interface WizardSliceProps {
  controller: SessionController;
}
