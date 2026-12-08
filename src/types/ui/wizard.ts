import type { ComponentChildren } from "preact";
import type { SessionController } from "../application.ts";
import type { BrowserStorageState } from "../browser-storage.ts";
import type { Question, Step } from "../questions.ts";
import type { ConceptFile } from "../session.ts";
import type { PhotoServices, SetAnswer } from "./fields.ts";
import type { ExportServices, FinishServices } from "./export.ts";
import type { PreviewServices } from "./preview.ts";

export interface StorageControlProps {
  state: BrowserStorageState;
  onRemember: () => Promise<boolean> | void;
  onTemporary: () => Promise<boolean> | void;
}

export interface WizardStepProps {
  step: Step;
  stepIndex: number;
  totalSteps: number;
  answers: Record<string, unknown>;
  concept: ConceptFile | null;
  showRequiredErrors: boolean;
  missingRequired?: MissingRequiredGroup[];
  arrivalNotice?: string | null;
  photo?: PhotoServices;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  finish?: FinishServices;
  storage?: StorageControlProps;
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
  stepIndex: number;
  totalSteps: number;
}

export interface ScreenShellProps {
  children: ComponentChildren;
}

export interface AppTopbarProps {
  stepIndex?: number;
  totalSteps?: number;
  children?: ComponentChildren;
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
  nextTitle?: string;
  onGoToStep: (stepIndex: number) => void;
}

export interface PreviewToggleProps {
  open: boolean;
  onToggle: () => void;
  buttonRef: { current: HTMLButtonElement | null };
}

export interface MissingRequiredGroup {
  step: Step;
  stepIndex: number;
  missing: Question[];
}

export interface MissingSummaryProps {
  groups: MissingRequiredGroup[];
  onGoToStep: (stepIndex: number) => void;
}

export interface BackToStartProps {
  needsConfirmation: boolean;
  onExit: () => void;
  concept?: ConceptFile | null;
  exportServices?: ExportServices;
}

export interface WizardShellProps {
  step: Step;
  steps: Step[];
  stepIndex: number;
  answers: Record<string, unknown>;
  concept: ConceptFile | null;
  showRequiredErrors: boolean;
  backToStart?: BackToStartProps;
  arrivalNotice?: string | null;
  photo?: PhotoServices;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  finish?: FinishServices;
  storage?: StorageControlProps;
  onAnswer: SetAnswer;
  onGoToStep: (stepIndex: number) => void;
}

export interface WizardProps {
  controller: SessionController;
  saveNow?: () => Promise<void>;
  backToStart?: BackToStartProps;
  arrivalNotice?: string | null;
  photo?: PhotoServices;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  finish?: FinishServices;
  storage?: StorageControlProps;
}

export interface WizardRuntimeServices {
  photo: PhotoServices | null;
  preview: PreviewServices | null;
  exportServices: ExportServices | null;
}
