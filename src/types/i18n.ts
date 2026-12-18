import type { Locale, LocaleTextGap } from "./locale.ts";

export interface LocaleKeyGaps {
  locale: Locale;
  keys: string[];
}

export interface I18nGapReport {
  ui: LocaleKeyGaps[];
  pdf: LocaleKeyGaps[];
  site: LocaleKeyGaps[];
  questions: LocaleTextGap[];
}
