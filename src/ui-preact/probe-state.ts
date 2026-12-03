import { QID } from "../constants/qids.ts";
import { assert, hasContent, isPresent } from "../guards.ts";
import type { SessionSnapshot } from "../types/application.ts";
import type { Question, QuestionSet } from "../types/questions.ts";

function isSummaryQid(qid: string): boolean {
  return qid === QID.summary;
}

export function profileStepIndex(questions: QuestionSet): number {
  const index = questions.steps.findIndex((step) =>
    step.questions.some((question) => isSummaryQid(question.qid))
  );
  return Math.max(0, index);
}

export function summaryQuestion(questions: QuestionSet): Question {
  const step = questions.steps[profileStepIndex(questions)];
  const question = step?.questions.find((item) => isSummaryQid(item.qid));
  assert(isPresent(question), "De profielvraag ontbreekt.");
  return question;
}

export function summaryAnswer(snapshot: SessionSnapshot): string {
  const answer = snapshot.concept?.answers[QID.summary];
  return typeof answer === "string" ? answer : "";
}

export function hasSummaryAnswer(snapshot: SessionSnapshot): boolean {
  return hasContent(summaryAnswer(snapshot));
}
