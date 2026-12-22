import type { AppSession } from "./wizard.ts";

export interface WizardLifecycleOptions {
  session: AppSession;
  isPwaReloading(): boolean;
}
