import { BRITISH_ENGLISH_LOCALE, DUTCH_LOCALE } from "./constants/locale.ts";
import { dictionaryFor } from "./locale-dictionary.ts";
import { SITE_EN_GB } from "./locales/site-en-GB.ts";
import { SITE_NL_NL } from "./locales/site-nl-NL.ts";
import type { Locale } from "./types/locale.ts";
import type { PublicSiteStrings } from "./types/public-site.ts";

const SITE_STRINGS: Record<Locale, PublicSiteStrings> = {
  [DUTCH_LOCALE]: SITE_NL_NL,
  [BRITISH_ENGLISH_LOCALE]: SITE_EN_GB,
};

export function siteStringsFor(locale: Locale): PublicSiteStrings {
  return dictionaryFor(SITE_STRINGS, locale);
}
