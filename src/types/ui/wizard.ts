import type { ComponentChildren, RefObject } from "preact";
import type { SessionController } from "../application.ts";
import type { BrowserStorageState } from "../browser-storage.ts";
import type { ResolvedQuestion, ResolvedStep } from "../questions.ts";
import type { ConceptFile } from "../session.ts";
import type { PhotoServices, SetAnswer } from "./fields.ts";
import type { ExportServices, FinishServices } from "./export.ts";
import type { PreviewPanel, StepDrawer } from "./panels.ts";
import type { PreviewServices } from "./preview.ts";

export interface StorageControlProps {
  state: BrowserStorageState;
  onRemember: () => Promise<boolean> | void;
  onTemporary: () => Promise<boolean> | void;
}

export interface WizardStepProps {
  step: ResolvedStep;
  stepIndex: number;
  totalSteps: number;
  nextTitle?: string;
  answers: Record<string, unknown>;
  concept: ConceptFile | null;
  showRequiredErrors: boolean;
  missingRequired?: MissingRequiredGroup[];
  arrivalNotice?: string | null;
  photo?: PhotoServices;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  finish?: FinishServices;
  onAnswer: SetAnswer;
  onGoToStep: (stepIndex: number) => void;
}

export interface QuestionCardProps {
  question: ResolvedQuestion;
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
  leading?: ComponentChildren;
  children?: ComponentChildren;
}

export interface WizardProgressProps {
  stepIndex: number;
  totalSteps: number;
}

export interface StepRailProps {
  steps: ResolvedStep[];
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
  buttonRef: RefObject<HTMLButtonElement>;
}

export interface StepDrawerToggleProps {
  open: boolean;
  onToggle: () => void;
  buttonRef: RefObject<HTMLButtonElement>;
}

export interface DrawerScrimProps {
  onClose: () => void;
}

export interface DrawerHeadProps {
  closeRef: RefObject<HTMLButtonElement>;
  onClose: () => void;
}

export interface SidebarFootProps {
  storage?: StorageControlProps;
  backToStart?: BackToStartProps;
  siteHref?: string;
  concept: ConceptFile | null;
  exportServices?: ExportServices;
}

export interface ShellTopbarProps {
  stepIndex: number;
  totalSteps: number;
  nextTitle?: string;
  drawer: StepDrawer;
  previewPanel: PreviewPanel;
  onGoToStep: (stepIndex: number) => void;
}

export interface ShellSidebarProps {
  steps: ResolvedStep[];
  stepIndex: number;
  drawer: StepDrawer;
  storage?: StorageControlProps;
  backToStart?: BackToStartProps;
  siteHref?: string;
  concept: ConceptFile | null;
  exportServices?: ExportServices;
}

export interface ShellPreviewRailProps {
  concept: ConceptFile | null;
  preview: PreviewServices | null;
  open: boolean;
  wide: boolean;
  panelRef: RefObject<HTMLElement>;
  closeRef: RefObject<HTMLButtonElement>;
  onRequestClose: () => void;
}

export interface MissingRequiredGroup {
  step: ResolvedStep;
  stepIndex: number;
  missing: ResolvedQuestion[];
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
  step: ResolvedStep;
  steps: ResolvedStep[];
  stepIndex: number;
  answers: Record<string, unknown>;
  concept: ConceptFile | null;
  showRequiredErrors: boolean;
  backToStart?: BackToStartProps;
  siteHref?: string;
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
  siteHref?: string;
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
