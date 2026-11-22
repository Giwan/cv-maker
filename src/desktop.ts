import type { BrowserWindowConstructor } from "./types/desktop.ts";

export function browserWindowCtor(): BrowserWindowConstructor | undefined {
  const candidate = (Deno as unknown as {
    BrowserWindow?: BrowserWindowConstructor;
  }).BrowserWindow;
  return typeof candidate === "function" ? candidate : undefined;
}
