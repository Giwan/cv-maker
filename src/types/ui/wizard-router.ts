import type { ComponentChildren } from "preact";
import type { BrowserTabStatus } from "../browser-tabs.ts";
import type { Locale } from "../locale.ts";
import type { PwaUpdateLifecycle } from "../pwa.ts";
import type { ConceptFile } from "../session.ts";
import type { PdfImportFlow } from "./import.ts";
import type { DoneScreenProps, StartScreenProps } from "./start.ts";
import type { BrowserTabOwnership } from "./tabs.ts";
import type { WizardActions } from "./wizard-actions.ts";
import type { WizardBoot } from "./wizard-boot.ts";
import type { WizardShutdown } from "./wizard-shutdown.ts";
import type { AppSession, WizardProps } from "./wizard.ts";

export interface WizardAppRouterProps {
  session: AppSession;
  locale: Locale;
  boot: WizardBoot;
  shutdown: WizardShutdown;
  pwaUpdate: PwaUpdateLifecycle;
  tabOwnership: BrowserTabOwnership;
  pdfImport: PdfImportFlow;
  actions: WizardActions;
  saveFailed: boolean;
  entryNotice: string | null;
}

export interface BootErrorRouteProps {
  startPort: AppSession["startPort"];
  message: string | null;
  onRetry: WizardBoot["boot"];
}

export interface DoneRouteProps extends DoneScreenProps {
  pendingImportDialog: ComponentChildren;
}

export interface ShutdownRouteProps {
  hasAnswers: boolean;
  error: WizardShutdown["error"];
  onClose: WizardShutdown["closeWith"];
  onBack: WizardShutdown["backFromShutdown"];
}

export interface StartRouteProps {
  start: StartScreenProps;
  conflict: boolean;
  onTakeOver: BrowserTabOwnership["takeOver"];
  onBrowseOnly: BrowserTabOwnership["browseOnly"];
  pendingImportDialog: ComponentChildren;
}

export interface WizardRouteProps {
  wizard: WizardProps;
  pwaUpdate: PwaUpdateLifecycle;
  saveFailed: boolean;
  tabStatus: BrowserTabStatus | undefined;
  concept: ConceptFile | null;
  onExitAfterTakeover: WizardActions["exitAfterTakeover"];
}
