import { isPresent } from "../../guards.ts";
import { installedBindings } from "./installed-bindings.ts";
import type { ConceptSavePort } from "../../types/application.ts";
import type { Handlers } from "../../types/bindings.ts";
import { codecBinding } from "./binding-codec.ts";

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
