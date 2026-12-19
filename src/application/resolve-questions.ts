import { resolveText, textInLocale } from "../locales.ts";
import { isPresent } from "../guards.ts";
import { setCanonicalLocale, setDeclaredLocales } from "./question-locales.ts";
import type { Locale, LocalisedText, ResolvedOption } from "../types/locale.ts";
import type {
  Question,
  QuestionSet,
  ResolvedQuestion,
  ResolvedQuestionSet,
  ResolvedStep,
  Step,
} from "../types/questions.ts";

export function questionSetLocale(
  set: QuestionSet,
  requested: Locale,
): Locale {
  return setDeclaredLocales(set).includes(requested)
    ? requested
    : setCanonicalLocale(set);
}

function resolveOption(
  option: LocalisedText,
  canonical: Locale,
  active: Locale,
): ResolvedOption {
  return {
    value: textInLocale(option, canonical),
    label: resolveText(option, active, canonical),
  };
}

function resolveOptionalText(
  text: LocalisedText | undefined,
  active: Locale,
  canonical: Locale,
): string | undefined {
  return isPresent(text) ? resolveText(text, active, canonical) : undefined;
}

function resolveQuestion(
  question: Question,
  canonical: Locale,
  active: Locale,
): ResolvedQuestion {
  return {
    ...question,
    label: resolveText(question.label, active, canonical),
    help: resolveOptionalText(question.help, active, canonical),
    placeholder: resolveOptionalText(question.placeholder, active, canonical),
    addLabel: resolveOptionalText(question.addLabel, active, canonical),
    example: resolveOptionalText(question.example, active, canonical),
    options: question.options?.map((option) =>
      resolveOption(option, canonical, active)
    ),
    questions: question.questions?.map((child) =>
      resolveQuestion(child, canonical, active)
    ),
  };
}

function resolveStep(
  step: Step,
  canonical: Locale,
  active: Locale,
): ResolvedStep {
  return {
    ...step,
    title: resolveText(step.title, active, canonical),
    intro: resolveOptionalText(step.intro, active, canonical),
    questions: step.questions.map((question) =>
      resolveQuestion(question, canonical, active)
    ),
  };
}

export function resolveQuestionSet(
  set: QuestionSet,
  requested: Locale,
): ResolvedQuestionSet {
  const canonical = setCanonicalLocale(set);
  const active = questionSetLocale(set, requested);
  return {
    ...set,
    title: resolveText(set.title, active, canonical),
    steps: set.steps.map((step) => resolveStep(step, canonical, active)),
  };
}
