import { createContext } from "preact";
import { useContext } from "preact/hooks";
import { DEFAULT_QUESTION_SET_CANONICAL_LOCALE } from "../constants/questions.ts";
import type { EditorLocales } from "../types/ui/editor.ts";

const FALLBACK_EDITOR_LOCALES: EditorLocales = {
  locales: [DEFAULT_QUESTION_SET_CANONICAL_LOCALE],
  canonical: DEFAULT_QUESTION_SET_CANONICAL_LOCALE,
};

export const EditorLocaleContext = createContext<EditorLocales>(
  FALLBACK_EDITOR_LOCALES,
);

export function useEditorLocales(): EditorLocales {
  return useContext(EditorLocaleContext);
}
