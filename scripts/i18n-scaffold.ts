import { localeCompletenessGaps } from "../src/application/question-locales.ts";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "../src/constants/locale.ts";
import { assert, hasContent, isEmpty, isPresent } from "../src/guards.ts";
import { missingDictionaryKeys } from "../src/locales/dictionary-parity.ts";
import { pdfStringsFor, stringsFor } from "../src/locales.ts";
import { siteStringsFor } from "../src/public-site-locales.ts";
import { defaultQuestions } from "../src/questions.ts";
import type { Locale, LocaleTextGap } from "../src/types/locale.ts";
import type { PublicSiteStrings } from "../src/types/public-site.ts";
import type { I18nGapReport, LocaleKeyGaps } from "../src/types/i18n.ts";

const STUB_OPTION = "--stub";
const REFERENCE_LOCALE = DEFAULT_LOCALE;
const NON_REFERENCE_LOCALES = SUPPORTED_LOCALES.filter((locale) =>
  locale !== REFERENCE_LOCALE
);

function dictionaryGaps<T>(
  reference: T,
  candidateFor: (locale: Locale) => T,
): LocaleKeyGaps[] {
  return NON_REFERENCE_LOCALES.map((locale) => ({
    locale,
    keys: missingDictionaryKeys(reference, candidateFor(locale), ""),
  })).filter((entry) => hasContent(entry.keys));
}

function uiDictionaryGaps(): LocaleKeyGaps[] {
  return dictionaryGaps(stringsFor(REFERENCE_LOCALE), stringsFor);
}

function pdfDictionaryGaps(): LocaleKeyGaps[] {
  return dictionaryGaps(pdfStringsFor(REFERENCE_LOCALE), pdfStringsFor);
}

function siteDictionaryGaps(): LocaleKeyGaps[] {
  return dictionaryGaps<PublicSiteStrings>(
    siteStringsFor(REFERENCE_LOCALE),
    siteStringsFor,
  );
}

function questionSetGaps(): LocaleTextGap[] {
  return localeCompletenessGaps(defaultQuestions());
}

function printDictionaryReport(
  name: string,
  gaps: LocaleKeyGaps[],
): void {
  for (const entry of gaps) {
    console.log(`${name} ${entry.locale}: ${entry.keys.length} missing`);
    for (const key of entry.keys) console.log(`  ${key}`);
  }
  if (isEmpty(gaps)) console.log(`${name}: complete`);
}

function printQuestionReport(gaps: LocaleTextGap[]): void {
  if (isEmpty(gaps)) {
    console.log("questions: complete");
    return;
  }
  console.log(`questions: ${gaps.length} missing`);
  for (const gap of gaps) {
    console.log(`  ${gap.path} ${gap.field} ${gap.locale}`);
  }
}

function stubReview(gaps: I18nGapReport): Record<string, unknown> {
  const stubbed = (keys: string[]) =>
    Object.fromEntries(keys.map((key) => [key, ""]));
  return {
    dictionaries: {
      ui: Object.fromEntries(
        gaps.ui.map((entry) => [entry.locale, stubbed(entry.keys)]),
      ),
      pdf: Object.fromEntries(
        gaps.pdf.map((entry) => [entry.locale, stubbed(entry.keys)]),
      ),
      site: Object.fromEntries(
        gaps.site.map((entry) => [entry.locale, stubbed(entry.keys)]),
      ),
    },
    questionSets: {
      default: gaps.questions.map((gap) => ({
        path: gap.path,
        field: gap.field,
        locale: gap.locale,
        text: "",
      })),
    },
  };
}

function hasFindings(gaps: I18nGapReport): boolean {
  return hasContent(gaps.ui) || hasContent(gaps.pdf) ||
    hasContent(gaps.site) || hasContent(gaps.questions);
}

async function main(): Promise<void> {
  const gaps: I18nGapReport = {
    ui: uiDictionaryGaps(),
    pdf: pdfDictionaryGaps(),
    site: siteDictionaryGaps(),
    questions: questionSetGaps(),
  };

  printDictionaryReport("ui", gaps.ui);
  printDictionaryReport("pdf", gaps.pdf);
  printDictionaryReport("site", gaps.site);
  printQuestionReport(gaps.questions);

  const stubIndex = Deno.args.indexOf(STUB_OPTION);
  const stubPath = stubIndex >= 0 ? Deno.args[stubIndex + 1] : null;
  if (stubIndex >= 0) {
    assert(isPresent(stubPath), "i18n-scaffold: --stub requires a path");
    await Deno.writeTextFile(
      stubPath,
      `${
        JSON.stringify(
          stubReview(gaps),
          null,
          2,
        )
      }\n`,
    );
    console.log(`review file written: ${stubPath}`);
  }

  if (hasFindings(gaps)) {
    console.error("i18n: incomplete translations found");
    Deno.exit(1);
  }
}

await main();
