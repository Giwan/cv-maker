import { LOCALE_LAUNCH_PARAM, SUPPORTED_LOCALES } from "../constants/locale.ts";
import { isPresent, isString, orEmpty } from "../guards.ts";
import { pickLocale } from "../locales.ts";
import type { BrowserLocaleNavigator, Locale } from "../types/locale.ts";

function launchParamLocale(): string | null {
  const search = (globalThis as { location?: { search?: string } }).location
    ?.search;
  if (!isString(search)) return null;
  return new URLSearchParams(search).get(LOCALE_LAUNCH_PARAM);
}

function browserNavigator(): BrowserLocaleNavigator | undefined {
  return (globalThis as { navigator?: BrowserLocaleNavigator }).navigator;
}

function browserLanguages(): string[] {
  const navigator = browserNavigator();
  return [...orEmpty(navigator?.languages), navigator?.language].filter(
    isPresent,
  );
}

export function detectLocale(): Locale {
  return pickLocale(
    [launchParamLocale(), ...browserLanguages()],
    SUPPORTED_LOCALES,
  );
}
