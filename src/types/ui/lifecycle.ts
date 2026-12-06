export interface LifecycleEventTarget {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

export interface PageShowEvent {
  persisted: boolean;
}

export type PageShowListener = (event: PageShowEvent) => void;

export interface PageShowEventTarget {
  addEventListener(type: string, listener: PageShowListener): void;
  removeEventListener(type: string, listener: PageShowListener): void;
}
