import { systemClock } from "../clock.ts";
import { QID } from "../constants/qids.ts";
import { isPresent } from "../guards.ts";
import { safeFileName } from "../naming.ts";
import type {
  ExportConceptPdfInput,
  ExportedConceptPdf,
} from "../types/application.ts";
import { renderConceptPdf } from "./render-concept-pdf.ts";

function suggestedBaseName(input: ExportConceptPdfInput): string {
  return `CV - ${safeFileName(input.concept.answers[QID.name])}`;
}

export async function exportConceptPdf(
  input: ExportConceptPdfInput,
): Promise<ExportedConceptPdf | null> {
  const clock = input.clock ?? systemClock;
  const rendered = await renderConceptPdf({
    concept: input.concept,
    questions: input.questions,
    photo: input.photo,
    clock,
    resolvePhotoReference: input.resolvePhotoReference,
    locale: input.locale,
  });
  const destination = await input.destination.exportPdf({
    suggestedBaseName: suggestedBaseName(input),
    bytes: rendered.bytes,
    pageCount: rendered.pageCount,
  });
  if (!isPresent(destination)) return null;
  return { ...destination, pageCount: rendered.pageCount };
}
