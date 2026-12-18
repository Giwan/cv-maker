import { isPresent } from "../../guards.ts";
import type { Handlers } from "../../types/bindings.ts";

export function installedBindings(): Partial<Handlers> | null {
  const candidate = (globalThis as { bindings?: Partial<Handlers> }).bindings;
  return isPresent(candidate) ? candidate : null;
}
