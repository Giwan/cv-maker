import { isPresent } from "../../guards.ts";
import type { ConceptSavePort } from "../../types/application.ts";
import type { Handlers } from "../../types/bindings.ts";
import { codecBinding } from "./binding-codec.ts";

function installedBindings(): Partial<Handlers> | null {
  const candidate = (globalThis as { bindings?: Partial<Handlers> }).bindings;
  return isPresent(candidate) ? candidate : null;
}

export function createBindingsSavePort(
  bindings: Partial<Handlers> | null = installedBindings(),
): ConceptSavePort | null {
  if (!isPresent(bindings?.saveConcept)) return null;
  const saveConcept = bindings.saveConcept;
  const saveWithCodec = codecBinding(saveConcept);
  return {
    save: async (concept) => {
      await saveWithCodec(concept);
    },
  };
}
