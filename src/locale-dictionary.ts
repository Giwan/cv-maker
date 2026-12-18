import { DEFAULT_LOCALE } from "./constants/locale.ts";
import type { Locale } from "./types/locale.ts";

export function dictionaryFor<T>(
  dictionary: Record<Locale, T>,
  locale: Locale,
): T {
  return dictionary[locale] ?? dictionary[DEFAULT_LOCALE];
}
