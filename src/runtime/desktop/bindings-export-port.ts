import { isPresent } from "../../guards.ts";
import type { Handlers } from "../../types/bindings.ts";
import type { PdfExportPort } from "../../types/ui/export.ts";
import { codecBinding } from "./binding-codec.ts";

function installedBindings(): Partial<Handlers> | null {
  const candidate = (globalThis as { bindings?: Partial<Handlers> }).bindings;
  return isPresent(candidate) ? candidate : null;
}

export function createBindingsExportPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): PdfExportPort | null {
  const exportSession = bindings?.exportSession;
  if (!isPresent(exportSession)) return null;
  const exportWithCodec = codecBinding(exportSession);
  return {
    exportPdf: async (concept) => {
      const result = await exportWithCodec(concept);
      if (!isPresent(result)) return null;
      return { pageCount: result.pageCount, path: result.path };
    },
  };
}

export function createBindingsClearPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): (() => Promise<void>) | null {
  const clearConcept = bindings?.clearConcept;
  if (!isPresent(clearConcept)) return null;
  const clearWithCodec = codecBinding(clearConcept);
  return async () => {
    await clearWithCodec();
  };
}
