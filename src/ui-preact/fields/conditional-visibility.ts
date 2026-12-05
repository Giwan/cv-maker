import { CONDITIONAL_VISIBILITY_RULES } from "../../constants/fields.ts";
import { isPresent } from "../../guards.ts";
import type { ConditionalVisibilityRule } from "../../types/ui/fields.ts";

const publishedAnswers = new Map<string, unknown>();

function isVisibilitySource(qid: string): boolean {
  return CONDITIONAL_VISIBILITY_RULES.some((rule) => rule.dependsOn === qid);
}

export function publishVisibilityAnswer(qid: string, value: unknown): void {
  if (isVisibilitySource(qid)) publishedAnswers.set(qid, value);
}

function visibilityRule(qid: string): ConditionalVisibilityRule | undefined {
  return CONDITIONAL_VISIBILITY_RULES.find((rule) => rule.qid === qid);
}

function hiddenByRule(rule: ConditionalVisibilityRule): boolean {
  return publishedAnswers.get(rule.dependsOn) === rule.hiddenWhen;
}

export function isConditionallyHidden(qid: string): boolean {
  const rule = visibilityRule(qid);
  if (!isPresent(rule)) return false;
  return hiddenByRule(rule);
}
