import type { ComponentChildren } from "preact";
import type { Locale, UiStrings } from "../locale.ts";
import type { SessionSnapshot } from "../application.ts";

export interface UiLocale {
  locale: Locale;
  strings: UiStrings;
  setLocale: (locale: Locale) => void;
}

export interface UiLocaleProviderProps {
  children: ComponentChildren;
}

export interface LocaleFallbackNoticeProps {
  snapshot: SessionSnapshot;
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
