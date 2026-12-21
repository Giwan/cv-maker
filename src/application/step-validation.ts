import { isAnswerFilled } from "./answer-validation.ts";
import { hasContent } from "../guards.ts";
import { STEP_FILL_STATE } from "../constants/wizard.ts";
import type { AnswerCheckQuestion, StepFillState } from "../types/questions.ts";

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

function stepHasFilledAnswer(
  step: { questions: AnswerCheckQuestion[] },
  answers: Record<string, unknown>,
): boolean {
  return step.questions.some((question) =>
    isAnswerFilled(question, answers[question.qid])
  );
}

function stepQuestionsFilled(
  step: { questions: AnswerCheckQuestion[] },
  answers: Record<string, unknown>,
): boolean {
  return step.questions.every((question) =>
    isAnswerFilled(question, answers[question.qid])
  );
}

export function stepFillState(
  step: { questions: AnswerCheckQuestion[] },
  answers: Record<string, unknown>,
): StepFillState {
  if (!hasContent(step.questions)) return STEP_FILL_STATE.none;
  if (stepQuestionsFilled(step, answers)) return STEP_FILL_STATE.full;
  if (
    stepHasFilledAnswer(step, answers) &&
    !hasMissingRequiredQuestions(step, answers)
  ) {
    return STEP_FILL_STATE.required;
  }
  return STEP_FILL_STATE.none;
}
