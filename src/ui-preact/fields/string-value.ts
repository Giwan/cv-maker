import { isString } from "../../guards.ts";

export function stringValue(value: unknown): string {
  return isString(value) ? value : "";
}
