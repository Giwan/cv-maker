import { renderPdf } from "../pdf.ts";
import { toResume } from "../resume.ts";
import { photoInputFor } from "./photo-visibility.ts";
import type { RenderConceptPdfInput } from "../types/application.ts";
import type { RenderedPdf } from "../types/session.ts";

export async function renderConceptPdf(
  input: RenderConceptPdfInput,
): Promise<RenderedPdf> {
  const resume = toResume(
    input.concept,
    input.questions,
    input.resolvePhotoReference,
  );
  const { bytes, pageCount } = await renderPdf({
    resume,
    photo: photoInputFor(input.concept, input.photo),
    concept: input.concept,
    clock: input.clock,
    locale: input.locale,
    templateId: input.concept.ui.templateId,
  });
  return { bytes, pageCount };
}
