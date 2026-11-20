/**
 * `Deno.BrowserWindow` bestaat alleen in de desktop-runtime; de types worden
 * (nog) niet met `deno types` meegeleverd. Hier staat een structurele
 * beschrijving van precies het deel dat de app gebruikt, zodat `deno check`
 * én `deno desktop` allebei typechecken.
 *
 * De vormen zijn geverifieerd tegen de echte API van Deno 2.9.8:
 * - `setApplicationMenu(menu: MenuItem[])`
 * - `MenuItem` is een union van `{ item: {...} }` en `{ submenu: {...} }`
 * - `menuclick` levert `detail: { id }`
 * - `bind()` verwacht een async handler
 */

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

/** Geeft de constructor als de app in de desktop-runtime draait. */
export function browserWindowCtor(): BrowserWindowConstructor | undefined {
  const candidate = (Deno as unknown as {
    BrowserWindow?: BrowserWindowConstructor;
  }).BrowserWindow;
  return typeof candidate === "function" ? candidate : undefined;
}
