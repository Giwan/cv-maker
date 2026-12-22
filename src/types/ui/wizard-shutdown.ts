import type { WizardScreenSetter } from "./wizard-boot.ts";
import type { AppSession } from "./wizard.ts";

export interface WizardShutdownOptions {
  session: AppSession;
  setScreen: WizardScreenSetter;
}

export interface WizardShutdown {
  error: string | null;
  closeWith(clear: boolean): Promise<void>;
  backFromShutdown(): void;
}
