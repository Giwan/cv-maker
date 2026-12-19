import { isPresent } from "../guards.ts";
import { localeName } from "../locales.ts";
import type { LocaleFallbackNoticeProps } from "../types/ui/locale.ts";
import { useStrings, useUiLocale } from "./locale-context.ts";

export function LocaleFallbackNotice(
  { snapshot }: LocaleFallbackNoticeProps,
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
