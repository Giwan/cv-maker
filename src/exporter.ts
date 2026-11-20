import { safeFileName, timestamp } from "./naming.ts";
import { exportDir } from "./paths.ts";
import { renderPdf } from "./pdf.ts";
import { toResume } from "./resume.ts";
import { uniquePath } from "./storage.ts";
import { clearConcept } from "./store/concept.ts";
import { readPhotoFor } from "./store/photos.ts";
import { loadQuestions } from "./store/questions.ts";
import type { QuestionSet } from "./types/questions.ts";
import type {
  ConceptFile,
  RenderedPdf,
  SessionResult,
} from "./types/session.ts";

/** Rendert het concept naar een PDF (met foto) zonder iets te bewaren. */
export async function renderSession(
  concept: ConceptFile,
  questions?: QuestionSet,
): Promise<RenderedPdf> {
  const set = questions ?? (await loadQuestions());
  const resume = toResume(concept, set);
  const photo = await readPhotoFor(concept);
  const { bytes, pageCount } = await renderPdf(resume, photo);
  return { bytes, pageCount };
}

/** Schrijft de PDF naar de exportmap onder een unieke naam. */
export async function exportSession(
  concept: ConceptFile,
): Promise<SessionResult> {
  const { bytes, pageCount } = await renderSession(concept);
  const name = safeFileName(concept.answers?.["basics.name"]);
  const path = await uniquePath(
    exportDir(),
    `CV - ${name} - ${timestamp()}`,
    "pdf",
  );
  await Deno.writeFile(path, bytes);
  return { path, pageCount };
}

/** Exporteert en wist daarna het concept en de foto. */
export async function finishSession(
  concept: ConceptFile,
): Promise<SessionResult> {
  const result = await exportSession(concept);
  await clearConcept();
  return result;
}
