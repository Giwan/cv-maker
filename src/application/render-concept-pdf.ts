import { systemClock } from "../clock.ts";
import { renderPdf } from "../pdf.ts";
import { toResume } from "../resume.ts";
import type { Clock } from "../types/clock.ts";
import type { PhotoInput } from "../types/pdf.ts";
import type { QuestionSet } from "../types/questions.ts";
import type { PhotoReferenceResolver } from "../types/resume.ts";
import type { ConceptFile, RenderedPdf } from "../types/session.ts";

export async function renderConceptPdf(
  concept: ConceptFile,
  questions: QuestionSet,
  photo?: PhotoInput,
  clock: Clock = systemClock,
  resolvePhotoReference?: PhotoReferenceResolver,
): Promise<RenderedPdf> {
  const resume = toResume(concept, questions, resolvePhotoReference);
  const { bytes, pageCount } = await renderPdf(resume, photo, concept, clock);
  return { bytes, pageCount };
}
