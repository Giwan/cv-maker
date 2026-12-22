import type { Handlers } from "./bindings.ts";

export interface MenuItem {
  item?: {
    label: string;
    id?: string;
    accelerator?: string;
    enabled?: boolean;
    checked?: boolean;
    tooltip?: string;
  };
  submenu?: { label: string; items: MenuItem[] };
}

export interface JsExecutionEnvelope {
  ok: boolean;
  value?: unknown;
}

export interface BrowserWindow extends EventTarget {
  bind(name: string, handler: (...args: never[]) => unknown): void;
  unbind(name: string): void;
  close(): void;
  show(): void;
  hide(): void;
  focus(): void;
  navigate(url: string): void;
  executeJs(script: string): Promise<unknown>;
  setApplicationMenu(menu: MenuItem[]): void;
  setTitle(title: string): void;
}

export interface BrowserWindowOptions {
  title?: string;
  width?: number;
  height?: number;
}

export type BrowserWindowConstructor = new (
  options?: BrowserWindowOptions,
) => BrowserWindow;

export interface DesktopAppOptions {
  windowConstructor: BrowserWindowConstructor;
  handlers: Handlers;
  port: number | string;
  selftestEnabled?: boolean;
  confirmFallback?: (question: string) => boolean;
  clearStoredConcept?: () => Promise<void>;
  runSelftest?: (target: BrowserWindow) => Promise<void>;
  schedule?: (callback: () => void, delayMs: number) => unknown;
}

export interface DesktopApp {
  window: BrowserWindow;
  localUrl(pathname: string): string;
  closeApp(clear: boolean): Promise<void>;
  requestShutdown(): Promise<void>;
}
