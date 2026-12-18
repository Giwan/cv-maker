import { DEFAULT_LOCALE } from "../../constants/locale.ts";
import { isRecord } from "../../guards.ts";
import { isLocale, urlWithLocale } from "../../locales.ts";
import { unwrappedExecutionResult } from "./execute-js.ts";
import type { BrowserWindow } from "../../types/desktop.ts";
import type { Locale } from "../../types/locale.ts";

export function menuClickId(event: Event): string | undefined {
  if (!isRecord(event) || !isRecord(event.detail)) return undefined;
  return typeof event.detail.id === "string" ? event.detail.id : undefined;
}

const DOCUMENT_LOCALE_SCRIPT = 'document.documentElement.getAttribute("lang")';

async function windowUiLocale(target: BrowserWindow): Promise<Locale> {
  try {
    const result = unwrappedExecutionResult(
      await target.executeJs(DOCUMENT_LOCALE_SCRIPT),
    );
    return isLocale(result) ? result : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function navigateWithWindowLocale(
  target: BrowserWindow,
  url: string,
): Promise<void> {
  const locale = await windowUiLocale(target);
  target.navigate(urlWithLocale(url, locale));
}
