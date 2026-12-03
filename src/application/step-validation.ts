import { isAnswerFilled } from "./answer-validation.ts";
import { hasContent } from "../guards.ts";
import type { Question, Step } from "../types/questions.ts";

export function isRequiredQuestion(question: Question): boolean {
  return question.required === true;
}

export function missingRequiredQuestions(
  step: Step,
  answers: Record<string, unknown>,
): Question[] {
  return step.questions.filter((question) =>
    isRequiredQuestion(question) &&
    !isAnswerFilled(question, answers[question.qid])
  );
}

export function hasMissingRequiredQuestions(
  step: Step,
  answers: Record<string, unknown>,
): boolean {
  return hasContent(missingRequiredQuestions(step, answers));
}
