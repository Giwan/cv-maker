import { isPresent } from "../../guards.ts";
import type { RuntimeBindings } from "../../types/runtime.ts";

export function installedBindings(): RuntimeBindings | null {
  const candidate = (globalThis as { bindings?: RuntimeBindings }).bindings;
  return isPresent(candidate) ? candidate : null;
}
