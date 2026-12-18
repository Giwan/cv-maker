import { isPresent } from "../../guards.ts";
import { installedBindings } from "./installed-bindings.ts";
import type { Handlers } from "../../types/bindings.ts";
import type { QuestionEditorPort } from "../../types/editor.ts";
import { codecBinding } from "./binding-codec.ts";

export function createBindingsQuestionEditorPort(
  bindings: Partial<Handlers> | null = installedBindings(),
): QuestionEditorPort | null {
  const { loadState, saveQuestions, exportQuestions, importQuestions } =
    bindings ?? {};
  if (
    !isPresent(loadState) || !isPresent(saveQuestions) ||
    !isPresent(exportQuestions) || !isPresent(importQuestions)
  ) return null;
  const loadWithCodec = codecBinding(loadState);
  const saveWithCodec = codecBinding(saveQuestions);
  const exportWithCodec = codecBinding(exportQuestions);
  const importWithCodec = codecBinding(importQuestions);
  return {
    loadQuestions: async () => (await loadWithCodec()).questions,
    saveQuestions: async (questions) => {
      await saveWithCodec(questions);
    },
    exportQuestions: async (locale) => await exportWithCodec(locale),
    importQuestions: async (json) => await importWithCodec(json),
  };
}
