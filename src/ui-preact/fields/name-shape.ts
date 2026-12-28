import { NAME_PART_SEPARATOR } from "../../constants/fields.ts";
import { hasContent } from "../../guards.ts";
import type { NameParts } from "../../types/ui/fields.ts";

export function splitFullName(value: string): NameParts {
  const normalized = value.trim();
  const separator = normalized.indexOf(NAME_PART_SEPARATOR);
  if (separator < 0) return { first: normalized, last: "" };
  return {
    first: normalized.slice(0, separator),
    last: normalized.slice(separator + 1).trimStart(),
  };
}

export function composeFullName(parts: NameParts): string {
  return [parts.first, parts.last]
    .map((part) => part.trim())
    .filter(hasContent)
    .join(NAME_PART_SEPARATOR);
}

export function sameNameParts(left: NameParts, right: NameParts): boolean {
  return left.first === right.first && left.last === right.last;
}
