export function assert(
  condition: unknown,
  message: string | Error,
): asserts condition {
  if (!condition) throw isError(message) ? message : new Error(message);
}

export function isPresent<T>(value: T | null | undefined): value is T {
  return value !== undefined && value !== null;
}

export function isError(value: unknown): value is Error {
  return value instanceof Error;
}

export function isString(value: unknown): value is string {
  return typeof value === "string";
}

export function isNonNullObject(value: unknown): boolean {
  return typeof value === "object" && value !== null;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return isNonNullObject(value) && !Array.isArray(value);
}

export function hasContent(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (isString(value)) return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}

export function isNonEmptyString(value: unknown): value is string {
  return isString(value) && hasContent(value);
}

export function hasMessage(value: string | null | undefined): value is string {
  return isPresent(value) && hasContent(value);
}

export function isEmpty(value: unknown): boolean {
  return !hasContent(value);
}

export function orEmpty<T>(items: readonly T[] | null | undefined): T[] {
  return isPresent(items) ? [...items] : [];
}

export function orElse<T, F>(
  value: T | null | undefined,
  fallback: F,
): T | F {
  return value ?? fallback;
}

export function orUndefined<T>(value: T | null | undefined): T | undefined {
  return value ?? undefined;
}

export function orFalse(value: boolean | null | undefined): boolean {
  return value ?? false;
}
