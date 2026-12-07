import { isPresent } from "../../guards.ts";
import type { Handlers } from "../../types/bindings.ts";
import type { QuestionEditorPort } from "../../types/editor.ts";
import { codecBinding } from "./binding-codec.ts";

function installedBindings(): Partial<Handlers> | null {
  const candidate = (globalThis as { bindings?: Partial<Handlers> }).bindings;
  return isPresent(candidate) ? candidate : null;
}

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
    exportQuestions: async () => await exportWithCodec(),
    importQuestions: async (json) => await importWithCodec(json),
  };
}
