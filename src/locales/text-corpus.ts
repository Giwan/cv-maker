import { setCanonicalLocale } from "../application/question-locales.ts";
import { SUPPORTED_LOCALES } from "../constants/locale.ts";
import {
  hasContent,
  isEmpty,
  isPresent,
  isRecord,
  isString,
} from "../guards.ts";
import { pdfStringsFor, stringsFor } from "../locales.ts";
import { siteStringsFor } from "../public-site-locales.ts";
import { readabilityIssues } from "../readability.ts";
import { childPath } from "./dictionary-parity.ts";
import { defaultQuestions } from "../questions.ts";
import type { Locale, LocalisedText } from "../types/locale.ts";
import type { Question, QuestionSet } from "../types/questions.ts";
import type {
  ReadabilityFailure,
  ReadabilityTarget,
} from "../types/readability.ts";

const LOCALISED_TEXT_FIELDS = [
  "label",
  "help",
  "placeholder",
  "addLabel",
  "example",
] as const;

const MARKUP_PATTERN = /<[^>]*>/g;
const WHITESPACE_PATTERN = /\s+/g;
const DIAGNOSTIC_PATH_PREFIXES = ["ui.server."];

function plainText(text: string): string {
  return text.replace(MARKUP_PATTERN, " ").replace(WHITESPACE_PATTERN, " ")
    .trim();
}

function pushText(
  out: ReadabilityTarget[],
  path: string,
  locale: Locale,
  raw: string,
): void {
  const text = plainText(raw);
  if (hasContent(text)) out.push({ path, locale, text });
}

function collectDictionaryTexts(
  value: unknown,
  path: string,
  locale: Locale,
  out: ReadabilityTarget[],
): void {
  if (isString(value)) {
    pushText(out, path, locale, value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      collectDictionaryTexts(item, `${path}[${index}]`, locale, out)
    );
    return;
  }
  if (isRecord(value)) {
    for (const [key, child] of Object.entries(value)) {
      collectDictionaryTexts(child, childPath(path, key), locale, out);
    }
  }
}

function collectLocalisedTexts(
  text: LocalisedText | undefined,
  path: string,
  canonical: Locale,
  out: ReadabilityTarget[],
): void {
  if (!isPresent(text)) return;
  if (isString(text)) {
    pushText(out, path, canonical, text);
    return;
  }
  for (const locale of SUPPORTED_LOCALES) {
    const value = text[locale];
    if (isString(value)) pushText(out, path, locale, value);
  }
}

function collectQuestionTexts(
  question: Question,
  path: string,
  canonical: Locale,
  out: ReadabilityTarget[],
): void {
  for (const field of LOCALISED_TEXT_FIELDS) {
    collectLocalisedTexts(question[field], `${path}.${field}`, canonical, out);
  }
  question.options?.forEach((option, index) =>
    collectLocalisedTexts(option, `${path}.options[${index}]`, canonical, out)
  );
  question.questions?.forEach((child, index) =>
    collectQuestionTexts(
      child,
      `${path}.questions[${index}]`,
      canonical,
      out,
    )
  );
}

function collectQuestionSetTexts(
  set: QuestionSet,
  out: ReadabilityTarget[],
): void {
  const canonical = setCanonicalLocale(set);
  collectLocalisedTexts(set.title, "questions.title", canonical, out);
  set.steps.forEach((step, stepIndex) => {
    const stepPath = `questions.steps[${stepIndex}]`;
    collectLocalisedTexts(step.title, `${stepPath}.title`, canonical, out);
    collectLocalisedTexts(step.intro, `${stepPath}.intro`, canonical, out);
    step.questions.forEach((question, questionIndex) =>
      collectQuestionTexts(
        question,
        `${stepPath}.questions[${questionIndex}]`,
        canonical,
        out,
      )
    );
  });
}

function isDiagnosticPath(path: string): boolean {
  return DIAGNOSTIC_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export function userFacingTexts(): ReadabilityTarget[] {
  const texts: ReadabilityTarget[] = [];
  for (const locale of SUPPORTED_LOCALES) {
    collectDictionaryTexts(stringsFor(locale), "ui", locale, texts);
    collectDictionaryTexts(pdfStringsFor(locale), "pdf", locale, texts);
    collectDictionaryTexts(siteStringsFor(locale), "site", locale, texts);
  }
  collectQuestionSetTexts(defaultQuestions(), texts);
  return texts.filter((entry) => !isDiagnosticPath(entry.path));
}

export function corpusReadabilityIssues(): ReadabilityFailure[] {
  return userFacingTexts().flatMap((target) => {
    const issues = readabilityIssues(target.text, target.locale);
    return isEmpty(issues) ? [] : [{ ...target, issues }];
  });
}
