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
  const rendered = await renderConceptPdf(
    input.concept,
    input.questions,
    input.photo,
    clock,
    input.resolvePhotoReference,
  );
  const destination = await input.destination.exportPdf({
    suggestedBaseName: suggestedBaseName(input),
    bytes: rendered.bytes,
    pageCount: rendered.pageCount,
  });
  if (!isPresent(destination)) return null;
  return { ...destination, pageCount: rendered.pageCount };
}
