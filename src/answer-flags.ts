import { ANSWER_NO, ANSWER_YES } from "./constants/answers.ts";

export function isYes(value: unknown): boolean {
  return value === ANSWER_YES;
}

export function isNo(value: unknown): boolean {
  return value === ANSWER_NO;
}
