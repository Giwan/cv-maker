import type { TemplatePageState, TemplateSetting } from "./template.ts";
import type { ComponentChildren, RefObject } from "preact";
import type { Locale } from "../locale.ts";
import type {
  PhotoPort,
  SaveCoordinator,
  SessionController,
} from "../application.ts";
import type {
  BrowserStorageCoordinator,
  BrowserStorageState,
} from "../browser-storage.ts";
import type { BrowserTabCoordinator } from "../browser-tabs.ts";
import type {
  ResolvedQuestion,
  ResolvedStep,
  StepFillState,
} from "../questions.ts";
import type { ConceptFile } from "../session.ts";
import type { PhotoServices, SetAnswer } from "./fields.ts";
import type { ExportServices, FinishServices, PdfExportRun } from "./export.ts";
import type { PreviewPanel, StepDrawer } from "./panels.ts";
import type { PreviewServices } from "./preview.ts";
import type { StartPort } from "./start.ts";
import type { ShutdownPort } from "./shutdown.ts";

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
  exportRun: PdfExportRun;
  finish?: FinishServices;
  onAnswer: SetAnswer;
  onGoToStep: (stepIndex: number) => void;
}

export interface QuestionCardProps {
  question: ResolvedQuestion;
  answers: Record<string, unknown>;
  showRequiredErrors: boolean;
  photo?: PhotoServices;
  contact?: boolean;
  onAnswer: SetAnswer;
}

export interface StepHeaderProps {
  title: string;
  intro?: string;
  stepId: string;
}

export interface ScreenShellProps {
  children: ComponentChildren;
}

export interface TopbarWorkspaceProps {
  previewOpen: boolean;
  storageLabel: string;
}

export interface TopbarStorageStatusProps {
  label?: string;
}

export interface AppTopbarProps {
  step?: WizardProgressProps;
  leading?: ComponentChildren;
  children?: ComponentChildren;
  workspace?: TopbarWorkspaceProps;
}

export interface TopbarProgressProps {
  step?: WizardProgressProps;
}

export interface WizardProgressProps {
  stepIndex: number;
  totalSteps: number;
}

export interface RailStepStatusInfo {
  iconPath: string;
  label: string;
}

export interface RailStepStatusProps {
  status: RailStepStatusInfo | null;
}

export interface RailStepNumberProps {
  index: number;
}

export interface RailStepMetaProps {
  current: boolean;
  index: number;
  status: RailStepStatusInfo | null;
}

export interface RailStepLabelProps {
  step: ResolvedStep;
}

export interface RailStepItemProps {
  step: ResolvedStep;
  index: number;
  current: boolean;
  fillState: StepFillState;
  onGoToStep: (stepIndex: number) => void;
}

export interface StepRailProps {
  steps: ResolvedStep[];
  stepIndex: number;
  answers: Record<string, unknown>;
  onGoToStep: (stepIndex: number) => void;
}

export interface WizardNavigationProps {
  stepIndex: number;
  totalSteps: number;
  nextTitle?: string;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  onGoToStep: (stepIndex: number) => void;
}

export type StepFooterNavigationProps = Omit<
  WizardNavigationProps,
  "exportServices" | "exportRun"
>;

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
  open: boolean;
  onClose: () => void;
}

export interface PreviewToggleGateProps {
  show: boolean;
  open: boolean;
  onToggle: () => void;
  buttonRef: RefObject<HTMLButtonElement>;
}

export interface SidebarStorageProps {
  storage?: StorageControlProps;
}

export interface SidebarBackToStartProps {
  backToStart?: BackToStartProps;
  concept: ConceptFile | null;
  exportServices?: ExportServices;
}

export interface SidebarSiteLinkProps {
  href?: string;
}

export interface DrawerHeadProps {
  closeRef: RefObject<HTMLButtonElement>;
  onClose: () => void;
}

export interface SidebarFootProps {
  template?: TemplateSetting;
  templatePage: TemplatePageState;
  onOpenTemplatePage: () => void;
  onOpenShortcuts: () => void;
  storage?: StorageControlProps;
  backToStart?: BackToStartProps;
  siteHref?: string;
  concept: ConceptFile | null;
  exportServices?: ExportServices;
}

export interface ShellTopbarProps {
  stepIndex: number;
  totalSteps: number;
  storageLabel: string;
  nextTitle?: string;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  drawer: StepDrawer;
  previewPanel: PreviewPanel;
  onGoToStep: (stepIndex: number) => void;
}

export interface ShellSidebarProps {
  steps: ResolvedStep[];
  stepIndex: number;
  answers: Record<string, unknown>;
  drawer: StepDrawer;
  onOpenShortcuts: () => void;
  template?: TemplateSetting;
  templatePage: TemplatePageState;
  storage?: StorageControlProps;
  backToStart?: BackToStartProps;
  siteHref?: string;
  concept: ConceptFile | null;
  exportServices?: ExportServices;
}

export interface ShellMainContentProps extends WizardStepProps {
  template?: TemplateSetting;
  templatePage: TemplatePageState;
}

export interface ShellPreviewRailProps {
  concept: ConceptFile | null;
  preview: PreviewServices | null;
  open: boolean;
  wide: boolean;
  panelRef: RefObject<HTMLElement>;
  closeRef: RefObject<HTMLButtonElement>;
  onRequestClose: () => void;
  panelKeyDown: PreviewPanel["panelKeyDown"];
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

export interface MissingSummaryGateProps {
  visible: boolean;
  groups?: MissingRequiredGroup[];
  onGoToStep: (stepIndex: number) => void;
}

export interface MissingGroupLineProps {
  group: MissingRequiredGroup;
  onGoToStep: (stepIndex: number) => void;
}

export interface ArrivalNoticeProps {
  text?: string | null;
}

export interface RequiredStepNoticeProps {
  visible: boolean;
}

export interface StepIntroProps {
  intro?: string;
}

export interface StepListenProps {
  title: string;
  intro?: string;
}

export interface EmptyStepContentProps {
  visible: boolean;
  concept: ConceptFile | null;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  finish?: FinishServices;
  photoPort?: PhotoPort;
  onBack: () => void;
}

export interface BackToStartProps {
  needsConfirmation: boolean;
  onExit: () => void;
  concept?: ConceptFile | null;
  exportServices?: ExportServices;
}

export interface WithdrawalDialogProps {
  confirming: boolean;
  onConfirm(): void;
  onCancel(): void;
}

export interface ExitConfirmationDialogProps {
  confirming: boolean;
  offersSave: boolean;
  busy: boolean;
  error?: string | null;
  notice?: string | null;
  onConfirm(): void;
  onCancel(): void;
  onSave(): void;
}

export interface WizardShellProps {
  step: ResolvedStep;
  steps: ResolvedStep[];
  stepIndex: number;
  storageLabel: string;
  answers: Record<string, unknown>;
  concept: ConceptFile | null;
  showRequiredErrors: boolean;
  backToStart?: BackToStartProps;
  siteHref?: string;
  arrivalNotice?: string | null;
  photo?: PhotoServices;
  preview?: PreviewServices;
  exportServices?: ExportServices;
  exportRun: PdfExportRun;
  finish?: FinishServices;
  storage?: StorageControlProps;
  template?: TemplateSetting;
  onOpenShortcuts: () => void;
  onAnswer: SetAnswer;
  onGoToStep: (stepIndex: number) => void;
}

export interface WizardProps {
  controller: SessionController;
  persistentByDefault?: boolean;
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

export interface SaveFailedNoticeProps {
  failed: boolean;
  text: string;
}

export interface AppSession {
  controller: SessionController;
  saveCoordinator: SaveCoordinator | null;
  persistentByDefault: boolean;
  browserStorage: BrowserStorageCoordinator | null;
  tabCoordinator: BrowserTabCoordinator | null;
  startPort: StartPort | null;
  shutdownPort: ShutdownPort | null;
  photo: PhotoServices | null;
  preview: PreviewServices | null;
  exportServices: ExportServices | null;
}

export type AppSessionFactory = (
  locale: Locale,
  onSaveState: (failed: boolean) => void,
) => AppSession;

export interface WizardAppProps {
  createSession: AppSessionFactory;
}
