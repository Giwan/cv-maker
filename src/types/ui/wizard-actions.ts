import type { Dispatch, StateUpdater } from "preact/hooks";
import type { BrowserStorageCoordinator } from "../browser-storage.ts";
import type { BrowserTabActivation } from "./tabs.ts";
import type { FinishServices } from "./export.ts";
import type { WizardBoot } from "./wizard-boot.ts";
import type { AppSession } from "./wizard.ts";

export type EntryNoticeSetter = Dispatch<StateUpdater<string | null>>;

export interface WizardActionsOptions {
  session: AppSession;
  boot: WizardBoot;
  claimActivation(activation: BrowserTabActivation): Promise<boolean>;
  setEntryNotice: EntryNoticeSetter;
}

export interface BrowserDraftTarget {
  storage: BrowserStorageCoordinator;
  draftId: string;
}

export interface WizardActions {
  startFresh(): Promise<void>;
  resumeStored(draftId?: string): Promise<void>;
  discardStoredDraft(draftId: string): Promise<void>;
  exitToStart(): Promise<void>;
  exitAfterTakeover(): Promise<void>;
  finish: FinishServices | undefined;
}
