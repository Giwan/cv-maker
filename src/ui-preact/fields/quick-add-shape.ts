import { DEFAULT_QUESTION_SET_ID } from "../../constants/questions.ts";
import { isPresent, orEmpty } from "../../guards.ts";
import { appendTextLine } from "../../text-lines.ts";
import type { UiStrings } from "../../types/locale.ts";

export function hasDefaultQuickAdd(questionSetId: string): boolean {
  return questionSetId === DEFAULT_QUESTION_SET_ID;
}

export function quickAddSuggestions(
  qid: string,
  strings: UiStrings,
  enabled: boolean,
): string[] {
  if (!enabled) return [];
  return orEmpty(strings.fields.quickAddSuggestions[qid]);
}

export function quickAddSuggestionDisabled(
  value: string,
  suggestion: string,
  maxLength: number | undefined,
): boolean {
  if (!isPresent(maxLength)) return false;
  return appendTextLine(value, suggestion).length > maxLength;
}
