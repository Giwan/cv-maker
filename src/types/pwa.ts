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

export interface PwaUpdateNoticeProps {
  controller: PwaUpdateController;
  busy?: boolean;
}
