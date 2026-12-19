import { isNonNullObject, isRecord } from "../guards.ts";

const deeplyFrozen = new WeakSet<object>();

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

function isFreezeExempt(value: unknown): boolean {
  return value instanceof Uint8Array || !isNonNullObject(value);
}

export function freezeDeep<T>(value: T): T {
  if (isFreezeExempt(value)) return value;
  const target = value as object;
  if (deeplyFrozen.has(target)) return value;
  if (Array.isArray(value)) {
    value.forEach(freezeDeep);
  } else if (isRecord(value)) {
    Object.values(value).forEach(freezeDeep);
  }
  Object.freeze(value);
  deeplyFrozen.add(target);
  return value;
}
