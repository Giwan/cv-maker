import { BRITISH_ENGLISH_LOCALE, DUTCH_LOCALE } from "./constants/locale.ts";
import { READABILITY_BUDGETS } from "./constants/readability.ts";
import { BASIC_WORDS_EN_GB } from "./locales/basic-words-en-GB.ts";
import { BASIC_WORDS_NL_NL } from "./locales/basic-words-nl-NL.ts";
import { hasContent, isEmpty, orEmpty } from "./guards.ts";
import type { Locale } from "./types/locale.ts";
import type { ReadabilityIssue, TextMetrics } from "./types/readability.ts";

const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu;
const SENTENCE_END = /[.!?…]+/u;
const ABBREVIATION_PATTERN =
  /\b(?:bijv|bv|enz|etc|e\.g|i\.e|t\.b\.v|z\.o|d\.w\.z|dhr|mevr|blz|pag|ca|jr|nr|vs|dr|mr|mrs|ms|sr|prof)\./giu;
const DECIMAL_PATTERN = /(\d)\.(\d)/g;
const VOWEL = /[aeiouyàáâäæèéêëìíîïòóôöøùúûüýÿ]/u;
const VOWEL_GROUP = /[aeiouyàáâäæèéêëìíîïòóôöøùúûüýÿ]+/gu;
const ENGLISH_SILENT_E = /[^aeiou]e$/u;
const ENGLISH_SYLLABIC_LE = /[^aeiou]le$/u;
const EXEMPT_WORD_LENGTH = 2;

const BASIC_WORDS: Record<Locale, ReadonlySet<string>> = {
  [DUTCH_LOCALE]: BASIC_WORDS_NL_NL,
  [BRITISH_ENGLISH_LOCALE]: BASIC_WORDS_EN_GB,
};

const READABILITY_SCORE: Record<
  Locale,
  (metrics: TextMetrics) => number
> = {
  [DUTCH_LOCALE]: (metrics) =>
    206.84 - 0.77 * metrics.avgSyllablesPerWord * 100 -
    0.93 * metrics.avgWordsPerSentence,
  [BRITISH_ENGLISH_LOCALE]: (metrics) =>
    206.585 - 1.015 * metrics.avgWordsPerSentence -
    84.6 * metrics.avgSyllablesPerWord,
};

function words(text: string): string[] {
  return orEmpty(text.toLowerCase().match(WORD_PATTERN));
}

function protectNonSentenceDots(text: string): string {
  return text
    .replace(ABBREVIATION_PATTERN, (match) => match.replaceAll(".", "․"))
    .replace(DECIMAL_PATTERN, "$1․$2");
}

function sentenceCount(text: string): number {
  return protectNonSentenceDots(text)
    .split(SENTENCE_END)
    .filter((fragment) => hasContent(fragment)).length;
}

function hasSilentE(letters: string): boolean {
  return ENGLISH_SILENT_E.test(letters) && !ENGLISH_SYLLABIC_LE.test(letters);
}

function countSyllables(word: string, locale: Locale): number {
  const letters = word.replace(/[^\p{L}]/gu, "");
  if (!VOWEL.test(letters)) return 1;
  let count = Math.max(letters.match(VOWEL_GROUP)?.length ?? 0, 1);
  if (locale === BRITISH_ENGLISH_LOCALE && hasSilentE(letters) && count > 1) {
    count -= 1;
  }
  return count;
}

export function textMetrics(text: string, locale: Locale): TextMetrics {
  const tokens = words(text);
  const sentences = sentenceCount(text);
  const syllables = tokens.reduce(
    (total, word) => total + countSyllables(word, locale),
    0,
  );
  return {
    sentences,
    words: tokens.length,
    avgWordsPerSentence: sentences > 0 ? tokens.length / sentences : 0,
    avgSyllablesPerWord: hasContent(tokens) ? syllables / tokens.length : 0,
  };
}

function vocabularyHas(
  vocabulary: ReadonlySet<string>,
  token: string,
): boolean {
  if (vocabulary.has(token)) return true;
  const stem = token.replace(/['’]s$/u, "");
  return stem !== token && vocabulary.has(stem);
}

function isRareWord(token: string, vocabulary: ReadonlySet<string>): boolean {
  if (token.length <= EXEMPT_WORD_LENGTH) return false;
  if (/\d/.test(token)) return false;
  return !vocabularyHas(vocabulary, token);
}

export function rareWordRatio(
  text: string,
  vocabulary: ReadonlySet<string>,
): number {
  const tokens = words(text);
  if (isEmpty(tokens)) return 0;
  const rare = tokens.filter((token) => isRareWord(token, vocabulary)).length;
  return rare / tokens.length;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function readabilityScore(metrics: TextMetrics, locale: Locale): number {
  if (metrics.words === 0 || metrics.sentences === 0) return 0;
  return READABILITY_SCORE[locale](metrics);
}

export function readabilityIssues(
  text: string,
  locale: Locale,
): ReadabilityIssue[] {
  const budget = READABILITY_BUDGETS[locale];
  const metrics = textMetrics(text, locale);
  if (metrics.words < budget.minWords) return [];
  const issues: ReadabilityIssue[] = [];
  if (metrics.avgWordsPerSentence > budget.maxAvgWordsPerSentence) {
    issues.push({
      kind: "sentence-length",
      value: round(metrics.avgWordsPerSentence),
      limit: budget.maxAvgWordsPerSentence,
    });
  }
  const score = readabilityScore(metrics, locale);
  if (score < budget.minScore) {
    issues.push({
      kind: "readability",
      value: round(score),
      limit: budget.minScore,
    });
  }
  const rare = rareWordRatio(text, BASIC_WORDS[locale]);
  if (rare > budget.maxRareWordRatio) {
    issues.push({
      kind: "rare-words",
      value: round(rare),
      limit: budget.maxRareWordRatio,
    });
  }
  return issues;
}
