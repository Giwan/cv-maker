import { QID } from "../constants/qids.ts";
import { assert, hasContent, isPresent } from "../guards.ts";
import { isGroup } from "../question-type.ts";
import type { SessionSnapshot } from "../types/application.ts";
import type { Question, QuestionSet } from "../types/questions.ts";

function isNameQid(qid: string): boolean {
  return qid === QID.name;
}

export function contactStepIndex(questions: QuestionSet): number {
  const index = questions.steps.findIndex((step) =>
    step.questions.some((question) => isNameQid(question.qid))
  );
  return Math.max(0, index);
}

export function nameQuestion(questions: QuestionSet): Question {
  const step = questions.steps[contactStepIndex(questions)];
  const question = step?.questions.find((item) => isNameQid(item.qid));
  assert(isPresent(question), "The name question is missing.");
  return question;
}

export function nameAnswer(snapshot: SessionSnapshot): string {
  const answer = snapshot.concept?.answers[QID.name];
  return typeof answer === "string" ? answer : "";
}

export function hasNameAnswer(snapshot: SessionSnapshot): boolean {
  return hasContent(nameAnswer(snapshot));
}

export function groupStepIndex(questions: QuestionSet): number {
  const index = questions.steps.findIndex((step) =>
    step.questions.some((question) => isGroup(question.type))
  );
  return Math.max(0, index);
}
