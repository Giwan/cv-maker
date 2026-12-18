import { createContext } from "preact";
import { useContext } from "preact/hooks";
import { DEFAULT_LOCALE } from "../constants/locale.ts";
import { UI_NL_NL } from "../locales/ui-nl-NL.ts";
import type { UiStrings } from "../types/locale.ts";
import type { UiLocale } from "../types/ui/locale.ts";

const FALLBACK_UI_LOCALE: UiLocale = {
  locale: DEFAULT_LOCALE,
  strings: UI_NL_NL,
  setLocale: () => {},
};

export const UiLocaleContext = createContext<UiLocale>(FALLBACK_UI_LOCALE);

export function useUiLocale(): UiLocale {
  return useContext(UiLocaleContext);
}

export function useStrings(): UiStrings {
  return useUiLocale().strings;
}
