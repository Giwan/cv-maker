import { CONDITIONAL_VISIBILITY_RULES } from "../../constants/fields.ts";
import { isPresent } from "../../guards.ts";
import type { ConditionalVisibilityRule } from "../../types/ui/fields.ts";

function visibilityRule(qid: string): ConditionalVisibilityRule | undefined {
  return CONDITIONAL_VISIBILITY_RULES.find((rule) => rule.qid === qid);
}

function hiddenByRule(
  rule: ConditionalVisibilityRule,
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
