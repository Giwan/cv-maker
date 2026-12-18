import { isAnswerFilled } from "./answer-validation.ts";
import { hasContent } from "../guards.ts";
import type { AnswerCheckQuestion } from "../types/questions.ts";

export function isRequiredQuestion(
  question: Pick<AnswerCheckQuestion, "required">,
): boolean {
  return question.required === true;
}

export function missingRequiredQuestions<Q extends AnswerCheckQuestion>(
  step: { questions: Q[] },
  answers: Record<string, unknown>,
): Q[] {
  return step.questions.filter((question) =>
    isRequiredQuestion(question) &&
    !isAnswerFilled(question, answers[question.qid])
  );
}

export function hasMissingRequiredQuestions(
  step: { questions: AnswerCheckQuestion[] },
  answers: Record<string, unknown>,
): boolean {
  return hasContent(missingRequiredQuestions(step, answers));
}
