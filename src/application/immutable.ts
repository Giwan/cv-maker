import { isNonNullObject, isRecord } from "../guards.ts";

export function copyValue<T>(value: T): T {
  if (value instanceof Uint8Array) return new Uint8Array(value) as T;
  if (Array.isArray(value)) return value.map(copyValue) as T;
  if (!isRecord(value)) return value;
  const copy: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    copy[key] = copyValue(item);
  }
  return copy as T;
}

export function freezeDeep<T>(value: T): T {
  if (value instanceof Uint8Array) return value;
  if (Array.isArray(value)) {
    value.forEach(freezeDeep);
  } else if (isRecord(value)) {
    Object.values(value).forEach(freezeDeep);
  }
  return isNonNullObject(value) ? Object.freeze(value) : value;
}
