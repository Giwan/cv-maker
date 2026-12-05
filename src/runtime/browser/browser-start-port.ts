import type { StartPort } from "../../types/ui/start.ts";

export function createBrowserStartPort(): StartPort {
  return {
    loadConcept: () => Promise.resolve(null),
    clearConcept: () => Promise.resolve(),
  };
}
