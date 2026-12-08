import type { TimeoutScheduler } from "./types/application.ts";

export function systemScheduler(): TimeoutScheduler {
  return {
    setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
    clearTimeout: (handle) => clearTimeout(handle as number),
  };
}
