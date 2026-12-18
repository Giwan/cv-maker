import { isRecord } from "./guards.ts";

function sortedEntries(
  record: Record<string, unknown>,
): Array<[string, unknown]> {
  return Object.entries(record).sort(([left], [right]) =>
    left < right ? -1 : left > right ? 1 : 0
  );
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    sortedEntries(value).map(([key, child]) => [key, stableValue(child)]),
  );
}

export function stableJson(value: unknown): string {
  return JSON.stringify(stableValue(value));
}
