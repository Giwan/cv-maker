import { GROUP_DEFAULT_MAX } from "../../constants/fields.ts";
import { hasContent, isEmpty, isPresent, isRecord } from "../../guards.ts";
import { isGroup } from "../../question-type.ts";
import type { GroupChildRun, GroupEntry } from "../../types/ui/fields.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";

export function entriesFromValue(value: unknown): GroupEntry[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord);
}

export function canAddGroupEntry(count: number, max: number): boolean {
  return count < max;
}

export function groupQuestionCanAdd(
  question: ResolvedQuestion,
  answers: Record<string, unknown>,
): boolean {
  if (!isGroup(question.type)) return false;
  const max = question.max ?? GROUP_DEFAULT_MAX;
  return canAddGroupEntry(entriesFromValue(answers[question.qid]).length, max);
}

export function childScopeFor(
  scope: string,
  qid: string,
  index: number,
): string {
  return `${scope}${qid}-${index}-`;
}

export function withAddedEntry(entries: GroupEntry[]): GroupEntry[] {
  return [...entries, {}];
}

export function withoutEntry(
  entries: GroupEntry[],
  index: number,
): GroupEntry[] {
  return entries.filter((_entry, position) => position !== index);
}

export function withChildValue(
  entries: GroupEntry[],
  index: number,
  qid: string,
  childValue: unknown,
): GroupEntry[] {
  return entries.map((entry, position) => {
    if (position !== index) return entry;
    const next = { ...entry };
    if (isEmpty(childValue)) delete next[qid];
    else next[qid] = childValue;
    return next;
  });
}

export function writeReport(entries: GroupEntry[]): unknown {
  return entries.some(hasContent) ? entries : null;
}

export function removeReport(entries: GroupEntry[]): unknown {
  return hasContent(entries) ? entries : null;
}

function sameKeys(left: GroupEntry, right: GroupEntry): boolean {
  const leftKeys = Object.keys(left);
  return leftKeys.length === Object.keys(right).length &&
    leftKeys.every((key) => key in right);
}

function sameValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length &&
      left.every((item, index) => sameValue(item, right[index]));
  }
  if (isRecord(left) && isRecord(right)) {
    return sameKeys(left, right) &&
      Object.keys(left).every((key) => sameValue(left[key], right[key]));
  }
  return false;
}

export function sameGroupValue(left: unknown, right: unknown): boolean {
  return sameValue(entriesFromValue(left), entriesFromValue(right));
}

export function childGridSpan(
  question: ResolvedQuestion,
  columns: number,
): number {
  return Math.max(1, Math.min(question.span ?? 1, columns));
}

export function childRuns(questions: ResolvedQuestion[]): GroupChildRun[] {
  const runs: GroupChildRun[] = [];
  for (const question of questions) {
    const last = runs[runs.length - 1];
    if (isPresent(question.rowGroup) && last?.rowGroup === question.rowGroup) {
      last.questions.push(question);
      continue;
    }
    runs.push({
      key: question.qid,
      rowGroup: question.rowGroup,
      questions: [question],
    });
  }
  return runs;
}
