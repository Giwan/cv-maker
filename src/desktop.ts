/**
 * Accessor voor de desktop-runtime. De structuurtypes van `Deno.BrowserWindow`
 * staan in `src/types/desktop.ts`.
 */

import type { BrowserWindowConstructor } from "./types/desktop.ts";

/** Geeft de constructor als de app in de desktop-runtime draait. */
export function browserWindowCtor(): BrowserWindowConstructor | undefined {
  const candidate = (Deno as unknown as {
    BrowserWindow?: BrowserWindowConstructor;
  }).BrowserWindow;
  return typeof candidate === "function" ? candidate : undefined;
}
