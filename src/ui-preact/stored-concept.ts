import { hasContent } from "../guards.ts";
import type { ConceptFile } from "../types/session.ts";

export function storedWithAnswers(
  concept: ConceptFile | null,
): ConceptFile | null {
  return hasContent(concept?.answers) ? concept : null;
}
