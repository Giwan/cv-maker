import type { Dispatch, StateUpdater } from "preact/hooks";
import type {
  BrowserStorageState,
  StoredDraftSummary,
} from "../browser-storage.ts";
import type { ConceptFile } from "../session.ts";
import type { WizardScreen } from "./screens.ts";
import type { StartPort } from "./start.ts";
import type { AppSession } from "./wizard.ts";

export type WizardScreenSetter = Dispatch<StateUpdater<WizardScreen>>;
export type StoredConceptSetter = Dispatch<
  StateUpdater<ConceptFile | null>
>;

export interface WizardBootOptions {
  session: AppSession;
}

export interface WizardBoot {
  screen: WizardScreen;
  bootError: string | null;
  storedConcept: ConceptFile | null;
  storedDrafts: StoredDraftSummary[];
  browserStorageState: BrowserStorageState | null;
  setScreen: WizardScreenSetter;
  setStoredConcept: StoredConceptSetter;
  showUnsupportedTabs(): void;
  showBootError(cause: unknown): void;
  boot(startPort: StartPort | null): Promise<void>;
}
