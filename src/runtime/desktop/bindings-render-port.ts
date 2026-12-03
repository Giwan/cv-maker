import { isPresent } from "../../guards.ts";
import type { PdfRenderPort } from "../../types/application.ts";
import type { Handlers } from "../../types/bindings.ts";

function installedBindings(): Partial<Handlers> | null {
  const candidate = (globalThis as { bindings?: Partial<Handlers> }).bindings;
  return isPresent(candidate) ? candidate : null;
}

export function createBindingsRenderPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): PdfRenderPort | null {
  const renderPdf = bindings?.renderPdf;
  if (!isPresent(renderPdf)) return null;
  return {
    render: (concept) => renderPdf(concept),
  };
}
