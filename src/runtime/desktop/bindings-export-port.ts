import { isPresent } from "../../guards.ts";
import type { Handlers } from "../../types/bindings.ts";
import type { PdfExportPort } from "../../types/ui/export.ts";

function installedBindings(): Partial<Handlers> | null {
  const candidate = (globalThis as { bindings?: Partial<Handlers> }).bindings;
  return isPresent(candidate) ? candidate : null;
}

export function createBindingsExportPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): PdfExportPort | null {
  const exportSession = bindings?.exportSession;
  if (!isPresent(exportSession)) return null;
  return {
    exportPdf: async (concept) => {
      const result = await exportSession(concept);
      return { pageCount: result.pageCount, path: result.path };
    },
  };
}

export function createBindingsClearPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): (() => Promise<void>) | null {
  const clearConcept = bindings?.clearConcept;
  if (!isPresent(clearConcept)) return null;
  return async () => {
    await clearConcept();
  };
}
