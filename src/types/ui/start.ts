import type { ComponentChildren } from "preact";
import type { Dispatch, StateUpdater } from "preact/hooks";
import type { StoredDraftSummary } from "../browser-storage.ts";
import type { ConceptFile, DecodedCvPdf } from "../session.ts";
import type { UnknownSetQuestionCompatibility } from "../question-compatibility.ts";
import type { ButtonVariant } from "./fields.ts";

export interface StartPort {
  loadConcept(): Promise<ConceptFile | null>;
  clearConcept(): Promise<void>;
}

export interface StartScreenProps {
  storedConcept: ConceptFile | null;
  storedDrafts?: StoredDraftSummary[];
  readOnly?: boolean;
  siteHref?: string;
  webRuntime?: boolean;
  stepCount?: number;
  onNew: () => Promise<void> | void;
  onResume: (draftId?: string) => Promise<void> | void;
  onDiscardDraft?: (draftId: string) => Promise<void>;
  onTakeOver?: () => Promise<boolean>;
  onOpenPdf: (bytes: Uint8Array) => Promise<void>;
}

export interface StartScreenActionsOptions {
  storedConcept: ConceptFile | null;
  onNew: StartScreenProps["onNew"];
  onDiscardDraft: StartScreenProps["onDiscardDraft"];
}

export interface StartScreenActions {
  error: string | null;
  confirmingWipe: boolean;
  confirmingNew: boolean;
  discardingDraftId: string | null;
  setConfirmingWipe: Dispatch<StateUpdater<boolean>>;
  setConfirmingNew: Dispatch<StateUpdater<boolean>>;
  setDiscardingDraftId: Dispatch<StateUpdater<string | null>>;
  requestNew(): void;
  confirmWipe(): void;
  confirmNew(): void;
  discardDraft(draftId: string): Promise<void>;
}

export interface BootErrorScreenProps {
  message: string;
  onRetry: () => void;
}

export interface DoneScreenProps {
  onNew: () => Promise<void> | void;
  onOpenPdf: (bytes: Uint8Array) => Promise<void>;
}

export interface PendingPdfImport {
  decoded: DecodedCvPdf;
  compatibility: UnknownSetQuestionCompatibility;
}

export interface PdfOpenButtonProps {
  label: string;
  variant?: ButtonVariant;
  iconPath?: string;
  onOpenPdf: (bytes: Uint8Array) => Promise<void>;
}

export interface PdfImportErrorProps {
  error?: string | null;
}

export interface SiteBackLinkProps {
  siteHref?: string;
}

export interface StartMetaProps {
  siteHref?: string;
  webRuntime: boolean;
}

export interface StartHeaderProps {
  siteHref?: string;
  webRuntime: boolean;
}

export interface LauncherChoiceProps {
  iconPath: string;
  title: string;
  body: string;
  action: ComponentChildren;
  hint?: ComponentChildren;
}

export interface NewCvChoiceProps {
  stepCount?: number;
  onActivate(): void;
}

export interface StepCountHintProps {
  stepCount?: number;
}

export interface OpenPdfChoiceProps {
  onOpenPdf: StartScreenProps["onOpenPdf"];
}

export interface ReadOnlyLauncherProps {
  onTakeOver?: StartScreenProps["onTakeOver"];
}

export interface LauncherChoicesProps {
  readOnly: boolean;
  stepCount?: number;
  onNew: NewCvChoiceProps["onActivate"];
  onOpenPdf: StartScreenProps["onOpenPdf"];
  onTakeOver?: StartScreenProps["onTakeOver"];
}

export interface PrivacyLinkProps {
  href?: string;
}

export interface PrivacyNoteProps {
  siteHref?: string;
}

export interface LegacyResumeCardProps {
  storedConcept?: ConceptFile | null;
  onResume: StartScreenProps["onResume"];
  onWipe(): void;
}

export interface StoredDraftCardProps {
  draft: StoredDraftSummary;
  position: number;
  readOnly: boolean;
  onResume: StartScreenProps["onResume"];
  onDiscard(draftId: string): void;
}

export interface StoredDraftActionsProps {
  readOnly: boolean;
  draftId: string;
  position: number;
  onResume(draftId?: string): Promise<void> | void;
  onDiscard(draftId: string): void;
}

export interface ResumeSectionProps {
  storedConcept: ConceptFile | null;
  storedDrafts: StoredDraftSummary[];
  readOnly: boolean;
  onResume: StartScreenProps["onResume"];
  onRequestDiscard(draftId: string): void;
  onRequestWipe(): void;
}

export interface StartErrorNoticeProps {
  error?: string | null;
}

export interface WipeConfirmDialogProps {
  confirming: boolean;
  onConfirm(): void;
  onCancel(): void;
}

export interface NewCvConfirmDialogProps {
  confirming: boolean;
  onConfirm(): void;
  onCancel(): void;
}

export interface DiscardDraftDialogProps {
  draftId?: string | null;
  onConfirm(draftId: string): void;
  onCancel(): void;
}
