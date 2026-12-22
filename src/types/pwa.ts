import type { SessionController } from "./application.ts";
import type { ExportServices } from "./ui/export.ts";

export interface PwaServiceWorker {
  state?: string;
  postMessage(message: unknown): void;
  addEventListener?(type: string, listener: () => void): void;
}

export interface PwaRegistration {
  installing: PwaServiceWorker | null;
  waiting: PwaServiceWorker | null;
  addEventListener(type: string, listener: () => void): void;
}

export interface PwaServiceWorkerContainer {
  controller: unknown;
  register(scriptURL: string): Promise<PwaRegistration>;
  addEventListener(type: string, listener: () => void): void;
}

export interface PwaNavigator {
  serviceWorker?: PwaServiceWorkerContainer;
}

export interface PwaReloadLocation {
  reload(): void;
}

export interface PwaUpdateController {
  applyUpdate(): void;
}

export interface PwaUpdateOptions {
  onAvailable(): void;
  onControlled(): void;
}

export interface PwaUpdateLifecycleOptions {
  saveNow?: () => Promise<void>;
  settleStorage?: () => Promise<void>;
}

export interface PwaUpdateLifecycle {
  available: boolean;
  dismissed: boolean;
  controller: PwaUpdateController | null;
  busy: boolean;
  isReloading(): boolean;
  dismiss(): void;
}

export interface PwaUpdateNoticeProps {
  controller: PwaUpdateController;
  sessionController: SessionController;
  exportServices?: ExportServices;
  busy?: boolean;
  onDismiss(): void;
}

export interface PwaUpdateNoticeGateProps {
  available: boolean;
  dismissed: boolean;
  controller: PwaUpdateController | null;
  sessionController: SessionController;
  exportServices?: ExportServices;
  busy?: boolean;
  onDismiss(): void;
}

export interface PwaUpdateActionsProps {
  offersSave: boolean;
  saveBusy: boolean;
  refreshBusy: boolean;
  refreshEmphasised: boolean;
  focusRefresh: boolean;
  onSave(): void;
  onRefresh(): void;
  onDismiss(): void;
}

export interface PwaUpdateFeedbackProps {
  status: string | null;
  error: string | null;
}

export interface PwaUpdateFeedbackErrorProps {
  error?: string | null;
}

export interface PwaUpdateFeedbackStatusProps {
  status?: string | null;
}

export interface PwaSaveButtonProps {
  offersSave: boolean;
  busy: boolean;
  disabled: boolean;
  onSave(): void;
}

export interface PwaUpdateConfirmDialogProps {
  confirming: boolean;
  exportAvailable: boolean;
  refreshesAfterSave: boolean;
  busy: boolean;
  error: string | null;
  notice: string | null;
  onRefreshWithoutSaving(): void;
  onCancel(): void;
  onSave(): void;
}
