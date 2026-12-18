import { useEffect, useMemo, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { stringsFor } from "../locales.ts";
import type { Locale } from "../types/locale.ts";
import { publishNativeUiLocale } from "../runtime/desktop/bindings-locale-port.ts";
import { detectLocale } from "./detect-locale.ts";
import { UiLocaleContext } from "./locale-context.ts";
import type { UiLocale } from "../types/ui/locale.ts";

function syncDocumentLocale(locale: Locale): void {
  const root = (globalThis as { document?: Document }).document
    ?.documentElement;
  root?.setAttribute("lang", locale);
  void publishNativeUiLocale(locale).catch(() => undefined);
}

export function UiLocaleProvider(
  { children }: { children: ComponentChildren },
) {
  const [locale, setLocale] = useState<Locale>(detectLocale);

  useEffect(() => {
    syncDocumentLocale(locale);
  }, [locale]);

  const value = useMemo<UiLocale>(() => ({
    locale,
    strings: stringsFor(locale),
    setLocale,
  }), [locale]);

  return (
    <UiLocaleContext.Provider value={value}>
      {children}
    </UiLocaleContext.Provider>
  );
}
