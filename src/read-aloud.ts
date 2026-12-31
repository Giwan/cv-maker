import { hasMessage, isPresent } from "./guards.ts";
import type { Locale } from "./types/locale.ts";

export function utteranceText(
  parts: readonly (string | undefined)[],
): string | undefined {
  const text = parts.filter(hasMessage).join(" ").trim();
  return hasMessage(text) ? text : undefined;
}

export function voiceForLocale<T extends { lang: string }>(
  lang: Locale,
  voices: readonly T[],
): T | undefined {
  const wanted = lang.toLowerCase();
  const exact = voices.find((voice) => voice.lang.toLowerCase() === wanted);
  if (isPresent(exact)) return exact;
  const language = wanted.split("-")[0];
  return voices.find((voice) => {
    const candidate = voice.lang.toLowerCase();
    return candidate === language || candidate.startsWith(`${language}-`);
  });
}
