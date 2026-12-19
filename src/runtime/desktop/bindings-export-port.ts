import { isPresent } from "../../guards.ts";
import { installedBindings } from "./installed-bindings.ts";
import type { PdfRenderViewProvider } from "../../types/application.ts";
import type { Handlers } from "../../types/bindings.ts";
import type { PdfExportPort } from "../../types/ui/export.ts";
import { codecBinding } from "./binding-codec.ts";

export function createBindingsExportPort(
  bindings: Partial<Handlers> | null = installedBindings(),
  view?: PdfRenderViewProvider,
): PdfExportPort | null {
  const exportSession = bindings?.exportSession;
  if (!isPresent(exportSession)) return null;
  const exportWithCodec = codecBinding(exportSession);
  return {
    writesBeforeReturning: true,
    exportPdf: async (concept) => {
      const result = await exportWithCodec(concept, view?.().locale);
      if (!isPresent(result)) return null;
      return { pageCount: result.pageCount, path: result.path, written: true };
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
