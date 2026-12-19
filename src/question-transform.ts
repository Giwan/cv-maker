import { TRANSFORM_TYPES } from "./constants/questions.ts";
import { isString } from "./guards.ts";
import type { Transform } from "./types/questions.ts";

const TRANSFORM_VALUES: readonly string[] = TRANSFORM_TYPES;

export function isTransform(value: unknown): value is Transform {
  return isString(value) && TRANSFORM_VALUES.includes(value);
}
