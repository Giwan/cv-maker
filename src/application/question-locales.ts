import { SUPPORTED_LOCALES } from "../constants/locale.ts";
import { DEFAULT_QUESTION_SET_CANONICAL_LOCALE } from "../constants/questions.ts";
import { isLocale, localeOrDefault } from "../locales.ts";
import { hasContent, isPresent, isString, orEmpty } from "../guards.ts";
import type { Locale, LocaleTextGap, LocalisedText } from "../types/locale.ts";
import type { Question, QuestionSet } from "../types/questions.ts";

export function setCanonicalLocale(set: QuestionSet): Locale {
  return localeOrDefault(set.locale, DEFAULT_QUESTION_SET_CANONICAL_LOCALE);
}

export function setDeclaredLocales(set: QuestionSet): Locale[] {
  const canonical = setCanonicalLocale(set);
  const declared = orEmpty(set.locales).filter(isLocale);
  return [...new Set([canonical, ...declared])];
}

export function addableLocales(set: QuestionSet): Locale[] {
  const declared = new Set(setDeclaredLocales(set));
  return SUPPORTED_LOCALES.filter((locale) => !declared.has(locale));
}

export function scaffoldLocalisedText(
  text: LocalisedText,
  locales: readonly Locale[],
  canonical: Locale,
): LocalisedText {
  const map: Partial<Record<Locale, string>> = isString(text)
    ? { [canonical]: text }
    : { ...text };
  for (const locale of locales) {
    if (!(locale in map)) map[locale] = "";
  }
  return map;
}

function scaffoldQuestion(
  question: Question,
  locales: readonly Locale[],
  canonical: Locale,
): void {
  const fields = [
    "label",
    "help",
    "placeholder",
    "addLabel",
    "example",
  ] as const;
  for (const field of fields) {
    const text = question[field];
    if (isPresent(text)) {
      question[field] = scaffoldLocalisedText(text, locales, canonical);
    }
  }
  question.options = question.options?.map((option) =>
    scaffoldLocalisedText(option, locales, canonical)
  );
  question.questions?.forEach((child) =>
    scaffoldQuestion(child, locales, canonical)
  );
}

export function scaffoldSetLocale(
  set: QuestionSet,
  locale: Locale,
): void {
  const canonical = setCanonicalLocale(set);
  const locales = [...new Set([...setDeclaredLocales(set), locale])];
  set.locales = locales;
  if (isPresent(set.title)) {
    set.title = scaffoldLocalisedText(set.title, locales, canonical);
  }
  set.steps.forEach((step) => {
    step.title = scaffoldLocalisedText(step.title, locales, canonical);
    if (isPresent(step.intro)) {
      step.intro = scaffoldLocalisedText(step.intro, locales, canonical);
    }
    step.questions.forEach((question) =>
      scaffoldQuestion(question, locales, canonical)
    );
  });
}

function hasLocaleEntry(text: LocalisedText, locale: Locale): boolean {
  return isString(text) || hasContent(text[locale]);
}

function isMissingLocaleEntry(
  text: LocalisedText | undefined,
  locale: Locale,
): boolean {
  return isPresent(text) && !hasLocaleEntry(text, locale);
}

function pushTextGap(
  gaps: LocaleTextGap[],
  path: string,
  field: string,
  text: LocalisedText | undefined,
  locale: Locale,
): void {
  if (isMissingLocaleEntry(text, locale)) {
    gaps.push({ path, locale, field });
  }
}

function optionGaps(
  options: LocalisedText[] | undefined,
  path: string,
  locale: Locale,
  gaps: LocaleTextGap[],
): void {
  options?.forEach((option, index) => {
    pushTextGap(gaps, `${path}.options[${index}]`, "options", option, locale);
  });
}

function questionGaps(
  question: Question,
  path: string,
  locale: Locale,
  gaps: LocaleTextGap[],
): void {
  pushTextGap(gaps, `${path}.label`, "label", question.label, locale);
  pushTextGap(gaps, `${path}.help`, "help", question.help, locale);
  pushTextGap(
    gaps,
    `${path}.placeholder`,
    "placeholder",
    question.placeholder,
    locale,
  );
  pushTextGap(gaps, `${path}.addLabel`, "addLabel", question.addLabel, locale);
  pushTextGap(gaps, `${path}.example`, "example", question.example, locale);
  optionGaps(question.options, path, locale, gaps);
  question.questions?.forEach((child, index) =>
    questionGaps(child, `${path}.questions[${index}]`, locale, gaps)
  );
}

export function localeCompletenessGaps(set: QuestionSet): LocaleTextGap[] {
  const gaps: LocaleTextGap[] = [];
  for (const locale of setDeclaredLocales(set)) {
    if (locale === setCanonicalLocale(set)) continue;
    pushTextGap(gaps, "title", "title", set.title, locale);
    set.steps.forEach((step, stepIndex) => {
      const stepPath = `steps[${stepIndex}]`;
      pushTextGap(gaps, `${stepPath}.title`, "title", step.title, locale);
      pushTextGap(gaps, `${stepPath}.intro`, "intro", step.intro, locale);
      step.questions.forEach((question, index) =>
        questionGaps(question, `${stepPath}.questions[${index}]`, locale, gaps)
      );
    });
  }
  return gaps;
}
