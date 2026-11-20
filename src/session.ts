/**
 * Facade voor de sessielaag. De opslag, export en import wonen in aparte
 * bestanden; hier komt alleen `loadState` samen.
 */

import { exportDir } from "./paths.ts";
import { loadConcept } from "./store/concept.ts";
import { loadQuestions } from "./store/questions.ts";
import type { LoadedState } from "./types/session.ts";
import { APP_VERSION } from "./version.ts";

export { APP_VERSION } from "./version.ts";
export { loadQuestions, saveQuestions } from "./store/questions.ts";
export { clearConcept, loadConcept, saveConcept } from "./store/concept.ts";
export { deletePhoto, loadPhoto, savePhoto } from "./store/photos.ts";
export { exportSession, finishSession, renderSession } from "./exporter.ts";
export {
  diffQuestions,
  exportQuestions,
  importQuestions,
} from "./questions-io.ts";

/** Alles wat de UI bij het opstarten nodig heeft. */
export async function loadState(): Promise<LoadedState> {
  return {
    questions: await loadQuestions(),
    concept: await loadConcept(),
    exportDirectory: exportDir(),
    appVersion: APP_VERSION,
  };
}
