import { isPresent } from "../../guards.ts";
import { installedBindings } from "./installed-bindings.ts";
import type {
  PdfRenderPort,
  PdfRenderViewProvider,
} from "../../types/application.ts";
import type { Handlers } from "../../types/bindings.ts";
import { codecBinding } from "./binding-codec.ts";

export function createBindingsRenderPort(
  bindings: Partial<Handlers> | null = installedBindings(),
  view?: PdfRenderViewProvider,
): PdfRenderPort | null {
  const renderPdf = bindings?.renderPdf;
  if (!isPresent(renderPdf)) return null;
  const renderWithCodec = codecBinding(renderPdf);
  return {
    render: async (concept) => await renderWithCodec(concept, view?.().locale),
  };
}
