import { TRANSFORM_TYPES } from "./constants/questions.ts";
import type { Transform } from "./types/questions.ts";

const TRANSFORM_VALUES: readonly string[] = TRANSFORM_TYPES;

export function isTransform(value: unknown): value is Transform {
  return typeof value === "string" && TRANSFORM_VALUES.includes(value);
}
