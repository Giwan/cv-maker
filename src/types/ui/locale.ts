import type { Locale, UiStrings } from "../locale.ts";

export interface UiLocale {
  locale: Locale;
  strings: UiStrings;
  setLocale: (locale: Locale) => void;
}

export interface LocaleChoiceProps {
  option: Locale;
  active: Locale;
  groupName: string;
  onChoose: (locale: Locale) => void;
}

export interface SetUiLocaleBinding {
  (input: { locale: Locale }): Promise<{ ok: true }>;
}
