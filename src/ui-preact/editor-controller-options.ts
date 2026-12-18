import { stringsFor } from "../locales.ts";
import type { QuestionEditorControllerOptions } from "../types/editor.ts";
import type { Locale } from "../types/locale.ts";

export function questionEditorControllerOptions(): QuestionEditorControllerOptions {
  function newStepTitle(canonical: Locale): string {
    return stringsFor(canonical).editor.newStepTitle;
  }
  return { newStepTitle };
}
