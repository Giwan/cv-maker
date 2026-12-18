import { systemClock } from "../../clock.ts";
import { portablePhotoReference } from "../../photo-reference.ts";
import type { PdfRenderPort } from "../../types/application.ts";
import type { BrowserRenderPortOptions } from "../../types/runtime-browser.ts";
import type { ConceptFile, RenderedPdf } from "../../types/session.ts";
import { conceptPhotoInput } from "./concept-photo-input.ts";

async function renderInBrowser(
  concept: ConceptFile,
  options: BrowserRenderPortOptions,
): Promise<RenderedPdf> {
  const clock = options.clock ?? systemClock;
  const view = options.view();
  const [useCase, photo] = await Promise.all([
    import("../../application/render-concept-pdf.ts"),
    conceptPhotoInput(concept, options.photoPort),
  ]);
  return await useCase.renderConceptPdf({
    concept,
    questions: view.questions,
    photo,
    clock,
    resolvePhotoReference: portablePhotoReference,
    locale: view.locale,
  });
}

export function createBrowserRenderPort(
  options: BrowserRenderPortOptions,
): PdfRenderPort {
  return {
    render: (concept) => renderInBrowser(concept, options),
  };
}
