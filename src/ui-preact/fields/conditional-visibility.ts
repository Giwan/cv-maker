import { CONDITIONAL_VISIBILITY_RULES } from "../../constants/fields.ts";
import { isPresent, isRecord } from "../../guards.ts";
import type {
  Question,
  QuestionVisibilityRule,
} from "../../types/questions.ts";
import type { ConditionalVisibilityRule } from "../../types/ui/fields.ts";

function visibilityRule(qid: string): ConditionalVisibilityRule | undefined {
  return CONDITIONAL_VISIBILITY_RULES.find((rule) => rule.qid === qid);
}

function hiddenByRule(
  rule: QuestionVisibilityRule,
  answers: Record<string, unknown>,
): boolean {
  return answers[rule.dependsOn] === rule.hiddenWhen;
}

export function isConditionallyHidden(
  qid: string,
  answers: Record<string, unknown>,
): boolean {
  const rule = visibilityRule(qid);
  if (!isPresent(rule)) return false;
  return hiddenByRule(rule, answers);
}

export function isHiddenByOwnRule(
  question: Pick<Question, "visibility">,
  answers: unknown,
): boolean {
  const rule = question.visibility;
  if (!isPresent(rule) || !isRecord(answers)) return false;
  return hiddenByRule(rule, answers);
}
