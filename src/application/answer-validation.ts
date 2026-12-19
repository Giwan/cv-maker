import { systemClock } from "../clock.ts";
import { EARLIEST_YEAR, YEARS_AHEAD } from "../constants/fields.ts";
import {
  hasContent,
  isEmpty,
  isPresent,
  isRecord,
  orElse,
  orEmpty,
} from "../guards.ts";
import { isGroup, isPeriod, isPicklist, isYear } from "../question-type.ts";
import type { Clock } from "../types/clock.ts";
import type { AnswerCheckQuestion } from "../types/questions.ts";
import { isYearFormat, yearNumber } from "../validate.ts";

export { isPresentMarker } from "../answers.ts";

function childHasContent(entry: unknown, child: AnswerCheckQuestion): boolean {
  return isRecord(entry) && !isEmpty(entry[child.qid]);
}

export function hasGroupAnswerContent(
  question: AnswerCheckQuestion,
  value: unknown,
): boolean {
  if (!Array.isArray(value)) return false;
  return value.some((entry) =>
    orEmpty(question.questions).some((child) => childHasContent(entry, child))
  );
}

export function isPeriodAnswerFilled(value: unknown): boolean {
  return isRecord(value) && hasContent(value.van);
}

export function isPicklistAnswerFilled(value: unknown): boolean {
  return Array.isArray(value) && hasContent(value);
}

export function isYearAnswerComplete(
  question: AnswerCheckQuestion,
  value: unknown,
): boolean {
  if (!isYearFormat(value)) return false;
  const year = yearNumber(value);
  if (isPresent(question.min) && year < question.min) return false;
  if (isPresent(question.max) && year > question.max) return false;
  return true;
}

function inputMinYear(question: AnswerCheckQuestion): number {
  return question.min ?? EARLIEST_YEAR;
}

function inputMaxYear(question: AnswerCheckQuestion, clock: Clock): number {
  return question.max ?? clock.now().getFullYear() + YEARS_AHEAD;
}

export function isYearInputValid(
  question: AnswerCheckQuestion,
  value: unknown,
  clock: Clock = systemClock,
): boolean {
  const text = String(orElse(value, "")).trim();
  if (!hasContent(text)) return true;
  if (!isYearFormat(text)) return false;
  const year = yearNumber(text);
  return year >= inputMinYear(question) &&
    year <= inputMaxYear(question, clock);
}

export function isAnswerFilled(
  question: AnswerCheckQuestion,
  value: unknown,
): boolean {
  if (isGroup(question.type)) return hasGroupAnswerContent(question, value);
  if (isPeriod(question.type)) return isPeriodAnswerFilled(value);
  if (isPicklist(question.type)) return isPicklistAnswerFilled(value);
  if (isYear(question.type)) return isYearAnswerComplete(question, value);
  return !isEmpty(value);
}
