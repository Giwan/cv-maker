import { exportDir } from "./paths.ts";
import { loadConcept } from "./store/concept.ts";
import { loadQuestions } from "./store/questions.ts";
import type { LoadedState } from "./types/session.ts";
import { APP_VERSION } from "./version.ts";

export { APP_VERSION } from "./version.ts";
export { loadQuestions, saveQuestions } from "./store/questions.ts";
export {
  clearConcept,
  conceptStore,
  loadConcept,
  saveConcept,
} from "./store/concept.ts";
export {
  deletePhoto,
  loadPhoto,
  photoStore,
  savePhoto,
} from "./store/photos.ts";
export { exportSession, finishSession, renderSession } from "./exporter.ts";
export { renderConceptPdf } from "./application/render-concept-pdf.ts";
export { decodeCvPdf } from "./application/decode-cv-pdf.ts";
export { importCvPdf, persistDecodedCv } from "./cv-import.ts";
export {
  diffQuestions,
  exportQuestions,
  importQuestions,
} from "./questions-io.ts";

export async function loadState(): Promise<LoadedState> {
  return {
    questions: await loadQuestions(),
    concept: await loadConcept(),
    exportDirectory: exportDir(),
    appVersion: APP_VERSION,
  };
}
