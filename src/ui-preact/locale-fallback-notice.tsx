import { isPresent } from "../guards.ts";
import type { SessionSnapshot } from "../types/application.ts";
import { localeName } from "../locales.ts";
import { useStrings, useUiLocale } from "./locale-context.ts";

export function LocaleFallbackNotice(
  { snapshot }: { snapshot: SessionSnapshot },
) {
  const { locale } = useUiLocale();
  const strings = useStrings();
  if (!isPresent(snapshot.concept) || snapshot.questionLocale === locale) {
    return null;
  }
  return (
    <aside class="locale-notice" aria-live="polite">
      {strings.locale.fallbackNotice(localeName(snapshot.questionLocale))}
    </aside>
  );
}
