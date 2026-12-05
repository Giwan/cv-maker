export interface UnloadEvent {
  preventDefault(): void;
  returnValue?: unknown;
}

export interface UnloadEventTarget {
  addEventListener(
    type: string,
    listener: (event: UnloadEvent) => void,
  ): void;
  removeEventListener(
    type: string,
    listener: (event: UnloadEvent) => void,
  ): void;
}
