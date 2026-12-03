import type { SessionController } from "../application.ts";
import type { Question, Step } from "../questions.ts";
import type { SetAnswer } from "./fields.ts";

export interface WizardStepProps {
  step: Step;
  stepIndex: number;
  totalSteps: number;
  answers: Record<string, unknown>;
  showRequiredErrors: boolean;
  onAnswer: SetAnswer;
  onGoToStep: (stepIndex: number) => void;
}

export interface QuestionCardProps {
  question: Question;
  answers: Record<string, unknown>;
  showRequiredErrors: boolean;
  onAnswer: SetAnswer;
}

export interface StepHeaderProps {
  title: string;
  intro?: string;
}

export interface WizardProgressProps {
  stepIndex: number;
  totalSteps: number;
}

export interface StepRailProps {
  steps: Step[];
  stepIndex: number;
  onGoToStep: (stepIndex: number) => void;
}

export interface WizardNavigationProps {
  stepIndex: number;
  totalSteps: number;
  onGoToStep: (stepIndex: number) => void;
}

export interface WizardShellProps {
  step: Step;
  steps: Step[];
  stepIndex: number;
  answers: Record<string, unknown>;
  showRequiredErrors: boolean;
  onAnswer: SetAnswer;
  onGoToStep: (stepIndex: number) => void;
}

export interface WizardSliceProps {
  controller: SessionController;
  saveNow?: () => Promise<void>;
}
