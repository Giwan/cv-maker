import { isPresent } from "../../guards.ts";
import type { Handlers } from "../../types/bindings.ts";
import type { StartPort } from "../../types/ui/start.ts";
import { codecBinding } from "./binding-codec.ts";

function installedBindings(): Partial<Handlers> | null {
  const candidate = (globalThis as { bindings?: Partial<Handlers> }).bindings;
  return isPresent(candidate) ? candidate : null;
}

export function createBindingsStartPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): StartPort | null {
  const { loadState, clearConcept } = bindings ?? {};
  if (!isPresent(loadState) || !isPresent(clearConcept)) return null;
  const loadWithCodec = codecBinding(loadState);
  const clearWithCodec = codecBinding(clearConcept);
  return {
    loadConcept: async () => (await loadWithCodec()).concept,
    clearConcept: async () => {
      await clearWithCodec();
    },
  };
}
