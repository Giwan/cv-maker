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

export interface MenuClickEvent extends Event {
  detail: { id: string };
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
