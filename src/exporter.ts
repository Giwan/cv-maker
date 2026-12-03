import { renderConceptPdf } from "./application/render-concept-pdf.ts";
import { systemClock } from "./clock.ts";
import { QID } from "./constants/qids.ts";
import { safeFileName, timestamp } from "./naming.ts";
import { exportDir } from "./paths.ts";
import { uniquePath } from "./storage.ts";
import { conceptStore } from "./store/concept.ts";
import { photoStore } from "./store/photos.ts";
import { loadQuestions } from "./store/questions.ts";
import type { Clock } from "./types/clock.ts";
import type { QuestionSet } from "./types/questions.ts";
import type { PdfWriter } from "./types/storage.ts";
import type {
  ConceptFile,
  RenderedPdf,
  SessionResult,
} from "./types/session.ts";

export async function renderSession(
  concept: ConceptFile,
  questions?: QuestionSet,
  clock: Clock = systemClock,
): Promise<RenderedPdf> {
  const set = questions ?? (await loadQuestions());
  const photo = await photoStore.readFor(concept);
  return await renderConceptPdf(concept, set, photo, clock);
}

export const filePdfWriter: PdfWriter = {
  write: (path, bytes) => Deno.writeFile(path, bytes),
};

export async function exportSession(
  concept: ConceptFile,
  clock: Clock = systemClock,
  writer: PdfWriter = filePdfWriter,
): Promise<SessionResult> {
  const { bytes, pageCount } = await renderSession(concept, undefined, clock);
  const name = safeFileName(concept.answers?.[QID.name]);
  const path = await uniquePath(
    exportDir(),
    `CV - ${name} - ${timestamp(clock.now())}`,
    "pdf",
  );
  await writer.write(path, bytes);
  return { path, pageCount };
}

export async function finishSession(
  concept: ConceptFile,
  clock: Clock = systemClock,
): Promise<SessionResult> {
  const result = await exportSession(concept, clock);
  await conceptStore.clear();
  return result;
}
