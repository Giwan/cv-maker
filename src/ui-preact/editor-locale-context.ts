import { createContext } from "preact";
import { useContext } from "preact/hooks";
import { DEFAULT_LOCALE } from "../constants/locale.ts";
import type { EditorLocales } from "../types/ui/editor.ts";

const FALLBACK_EDITOR_LOCALES: EditorLocales = {
  locales: [DEFAULT_LOCALE],
  canonical: DEFAULT_LOCALE,
};

export const EditorLocaleContext = createContext<EditorLocales>(
  FALLBACK_EDITOR_LOCALES,
);

export function useEditorLocales(): EditorLocales {
  return useContext(EditorLocaleContext);
}
