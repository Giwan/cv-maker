import {
  BRITISH_ENGLISH_LOCALE,
  DEFAULT_LOCALE,
  DUTCH_LOCALE,
  LOCALE_LAUNCH_PARAM,
  LOCALE_NAMES,
  SUPPORTED_LOCALES,
} from "./constants/locale.ts";
import { codedErrorDetail } from "./coded-error.ts";
import { dictionaryFor } from "./locale-dictionary.ts";
import { errorMessage } from "./error-message.ts";
import { validationErrorFromDetail } from "./validation-error.ts";
import { hasContent, isEmpty, isNonEmptyString, isPresent } from "./guards.ts";
import { PDF_EN_GB } from "./locales/pdf-en-GB.ts";
import { PDF_NL_NL } from "./locales/pdf-nl-NL.ts";
import { UI_EN_GB } from "./locales/ui-en-GB.ts";
import { UI_NL_NL } from "./locales/ui-nl-NL.ts";
import type {
  Locale,
  LocalisedText,
  PdfStrings,
  UiStrings,
} from "./types/locale.ts";
import type { ValidationError } from "./types/validation.ts";

const UI_STRINGS: Record<Locale, UiStrings> = {
  [DUTCH_LOCALE]: UI_NL_NL,
  [BRITISH_ENGLISH_LOCALE]: UI_EN_GB,
};

const PDF_STRINGS: Record<Locale, PdfStrings> = {
  [DUTCH_LOCALE]: PDF_NL_NL,
  [BRITISH_ENGLISH_LOCALE]: PDF_EN_GB,
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" &&
    (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function localeOrDefault(
  value: unknown,
  fallback: Locale = DEFAULT_LOCALE,
): Locale {
  return isLocale(value) ? value : fallback;
}

export function stringsFor(locale: Locale): UiStrings {
  return dictionaryFor(UI_STRINGS, locale);
}

export function pdfStringsFor(locale: Locale): PdfStrings {
  return dictionaryFor(PDF_STRINGS, locale);
}

function firstTextValue(text: Partial<Record<Locale, string>>): string {
  return Object.values(text).find((value) => hasContent(value)) ?? "";
}

export function textInLocale(
  text: LocalisedText | undefined,
  locale: Locale,
): string {
  if (typeof text === "string") return text;
  if (!isPresent(text)) return "";
  return text[locale] ?? "";
}

export function resolveText(
  text: LocalisedText | undefined,
  locale: Locale,
  fallback: Locale = DEFAULT_LOCALE,
): string {
  if (typeof text === "string") return text;
  if (!isPresent(text)) return "";
  const direct = [text[locale], text[fallback], text[DEFAULT_LOCALE]].find(
    hasContent,
  );
  return direct ?? firstTextValue(text);
}

export function hasLocaleText(
  text: LocalisedText | undefined,
  locale: Locale,
): boolean {
  if (typeof text === "string") return isNonEmptyString(text);
  return isPresent(text) && isNonEmptyString(text[locale]);
}

export function localisedGet(
  text: LocalisedText | undefined,
  locale: Locale,
  canonical: Locale,
): string {
  return resolveText(text, locale, canonical);
}

function asLocaleMap(
  text: LocalisedText | undefined,
  canonical: Locale,
): Partial<Record<Locale, string>> {
  if (typeof text === "string") return { [canonical]: text };
  return { ...(text ?? {}) };
}

export function localisedSet(
  text: LocalisedText | undefined,
  locale: Locale,
  canonical: Locale,
  value: string,
): LocalisedText {
  const map = asLocaleMap(text, canonical);
  if (isEmpty(value)) delete map[locale];
  else map[locale] = value;
  if (locale === canonical && typeof text === "string") return value;
  return map;
}

export function localeLanguageCode(locale: string): string {
  return locale.split("-")[0];
}

export function localeName(locale: string): string {
  return LOCALE_NAMES[locale] ?? locale;
}

export function urlWithLocale(url: string, locale: Locale): string {
  const target = new URL(url);
  target.searchParams.set(LOCALE_LAUNCH_PARAM, locale);
  return target.toString();
}

export function pickLocale(
  candidates: readonly (string | null | undefined)[],
  supported: readonly Locale[],
): Locale {
  for (const candidate of candidates) {
    if (!isPresent(candidate)) continue;
    const exact = supported.find((locale) => locale === candidate);
    if (isPresent(exact)) return exact;
    const language = localeLanguageCode(candidate).toLowerCase();
    const byLanguage = supported.find((locale) =>
      localeLanguageCode(locale).toLowerCase() === language
    );
    if (isPresent(byLanguage)) return byLanguage;
  }
  return DEFAULT_LOCALE;
}

export function validationText(
  error: ValidationError,
  strings: UiStrings,
): string {
  const detail = strings.validation[error.code]({
    path: error.path,
    ...(error.params ?? {}),
  });
  return hasContent(error.path) ? `${error.path}: ${detail}` : detail;
}

export function errorText(cause: unknown, strings: UiStrings): string {
  const detail = codedErrorDetail(cause);
  if (!isPresent(detail)) return errorMessage(cause);
  const validation = validationErrorFromDetail(detail.detail);
  const params = isPresent(validation)
    ? { ...detail.params, detail: validationText(validation, strings) }
    : detail.params;
  return strings.errors[detail.code](params);
}
