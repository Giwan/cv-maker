import { PRESENT } from "./constants/answers.ts";

export function isPresentMarker(value: unknown): boolean {
  return value === PRESENT;
}
