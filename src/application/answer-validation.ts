import { systemClock } from "../clock.ts";
import { hasContent, isEmpty, isPresent, isRecord } from "../guards.ts";
import { isGroup, isPeriod, isPicklist, isYear } from "../question-type.ts";
import type { Clock } from "../types/clock.ts";
import type { Question } from "../types/questions.ts";
import { isYearFormat, yearNumber } from "../validate.ts";

const EARLIEST_YEAR = 1950;
const YEARS_AHEAD = 6;

export { isPresentMarker } from "../answers.ts";

function childHasContent(entry: unknown, child: Question): boolean {
  return isRecord(entry) && !isEmpty(entry[child.qid]);
}

export function hasGroupAnswerContent(
  question: Question,
  value: unknown,
): boolean {
  if (!Array.isArray(value)) return false;
  return value.some((entry) =>
    (question.questions ?? []).some((child) => childHasContent(entry, child))
  );
}

export function isPeriodAnswerFilled(value: unknown): boolean {
  return isRecord(value) && hasContent(value.van);
}

export function isPicklistAnswerFilled(value: unknown): boolean {
  return Array.isArray(value) && hasContent(value);
}

export function isYearAnswerComplete(
  question: Question,
  value: unknown,
): boolean {
  if (!isYearFormat(value)) return false;
  const year = yearNumber(value);
  if (isPresent(question.min) && year < question.min) return false;
  if (isPresent(question.max) && year > question.max) return false;
  return true;
}

function inputMinYear(question: Question): number {
  return question.min ?? EARLIEST_YEAR;
}

function inputMaxYear(question: Question, clock: Clock): number {
  return question.max ?? clock.now().getFullYear() + YEARS_AHEAD;
}

export function isYearInputValid(
  question: Question,
  value: unknown,
  clock: Clock = systemClock,
): boolean {
  const text = String(value ?? "").trim();
  if (!hasContent(text)) return true;
  if (!isYearFormat(text)) return false;
  const year = yearNumber(text);
  return year >= inputMinYear(question) &&
    year <= inputMaxYear(question, clock);
}

export function isAnswerFilled(question: Question, value: unknown): boolean {
  if (isGroup(question.type)) return hasGroupAnswerContent(question, value);
  if (isPeriod(question.type)) return isPeriodAnswerFilled(value);
  if (isPicklist(question.type)) return isPicklistAnswerFilled(value);
  if (isYear(question.type)) return isYearAnswerComplete(question, value);
  return !isEmpty(value);
}
