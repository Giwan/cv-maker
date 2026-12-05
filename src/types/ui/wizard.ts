import type { SessionController } from "../application.ts";
import type { Question, Step } from "../questions.ts";
import type { ConceptFile } from "../session.ts";
import type { PhotoServices, SetAnswer } from "./fields.ts";
import type { ExportServices, FinishServices } from "./export.ts";
import type { PreviewServices } from "./preview.ts";

export interface WizardStepProps {
  step: Step;
  stepIndex: number;
  totalSteps: number;
  answers: Record<string, unknown>;
  concept: ConceptFile | null;
  showRequiredErrors: boolean;
  photo?: PhotoServices;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  finish?: FinishServices;
  onAnswer: SetAnswer;
  onGoToStep: (stepIndex: number) => void;
}

export interface QuestionCardProps {
  question: Question;
  answers: Record<string, unknown>;
  showRequiredErrors: boolean;
  photo?: PhotoServices;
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
  concept: ConceptFile | null;
  showRequiredErrors: boolean;
  photo?: PhotoServices;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  finish?: FinishServices;
  onAnswer: SetAnswer;
  onGoToStep: (stepIndex: number) => void;
}

export interface WizardProps {
  controller: SessionController;
  saveNow?: () => Promise<void>;
  photo?: PhotoServices;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  finish?: FinishServices;
}

export interface WizardRuntimeServices {
  photo: PhotoServices | null;
  preview: PreviewServices | null;
  exportServices: ExportServices | null;
}
