import { QUESTION_VARIANT } from "./constants/questions.ts";
import type { Question } from "./types/questions.ts";

export function allowsCustomAnswers(
  question: Pick<Question, "allowCustom">,
): boolean {
  return question.allowCustom !== false;
}

export function allowsRepetition(
  question: Pick<Question, "repeatable">,
): boolean {
  return question.repeatable !== false;
}

export function hasSwitchVariant(
  question: Pick<Question, "variant">,
): boolean {
  return question.variant === QUESTION_VARIANT.switch;
}
