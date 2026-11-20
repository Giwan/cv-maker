/** Eenvoudige type- en leegtechecks, gedeeld door de datalaag. */

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Waar als de waarde inhoud heeft: geen lege string, lijst of object. */
export function hasContent(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value as object).length > 0;
  return true;
}

export function isEmpty(value: unknown): boolean {
  return !hasContent(value);
}
