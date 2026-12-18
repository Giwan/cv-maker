import { codedError } from "../../coded-error.ts";
import { UI_ERROR } from "../../constants/errors.ts";
import { assert, isRecord } from "../../guards.ts";
import { isLocale } from "../../locales.ts";
import type { Locale } from "../../types/locale.ts";

export function uiLocaleFromBindingInput(input: unknown): Locale {
  const locale = isRecord(input) ? input.locale : undefined;
  assert(isLocale(locale), codedError(UI_ERROR.invalidUiLocale));
  return locale;
}
