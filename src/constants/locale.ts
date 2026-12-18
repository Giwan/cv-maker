export const DUTCH_LOCALE = "nl-NL";
export const BRITISH_ENGLISH_LOCALE = "en-GB";

export const SUPPORTED_LOCALES = [
  DUTCH_LOCALE,
  BRITISH_ENGLISH_LOCALE,
] as const;

export const DEFAULT_LOCALE = BRITISH_ENGLISH_LOCALE;

export const LOCALE_LAUNCH_PARAM = "lang";

export const LOCALE_NAMES: Record<string, string> = {
  [DUTCH_LOCALE]: "Nederlands",
  [BRITISH_ENGLISH_LOCALE]: "English",
};
