import { hasContent, isRecord } from "../guards.ts";

function childPath(path: string, key: string): string {
  return hasContent(path) ? `${path}.${key}` : key;
}

function missingLeaf(reference: unknown, candidate: unknown): boolean {
  if (typeof reference !== typeof candidate) return true;
  return typeof reference === "string" && hasContent(reference) &&
    !hasContent(candidate);
}

function missingArrayKeys(
  reference: unknown[],
  candidate: unknown,
  path: string,
): string[] {
  if (!Array.isArray(candidate)) return [path];
  return reference.flatMap((value, index) => {
    const entryPath = `${path}[${index}]`;
    return index in candidate
      ? missingDictionaryKeys(value, candidate[index], entryPath)
      : [entryPath];
  });
}

export function missingDictionaryKeys(
  reference: unknown,
  candidate: unknown,
  path = "",
): string[] {
  if (Array.isArray(reference)) {
    return missingArrayKeys(reference, candidate, path);
  }
  if (!isRecord(reference)) {
    return missingLeaf(reference, candidate) ? [path] : [];
  }
  if (!isRecord(candidate)) return [path];
  return Object.entries(reference).flatMap(([key, value]) => {
    const entryPath = childPath(path, key);
    return key in candidate
      ? missingDictionaryKeys(value, candidate[key], entryPath)
      : [entryPath];
  });
}
