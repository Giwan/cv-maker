import { isRecord } from "../guards.ts";

export function fieldsOf(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}
