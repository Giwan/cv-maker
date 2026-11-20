export function assertEquals(
  actual: unknown,
  expected: unknown,
  message = "Waarden zijn niet gelijk",
): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    throw new Error(`${message}\n  actual:   ${a}\n  expected: ${e}`);
  }
}

export function assert(condition: unknown, message = "Assertie mislukt"): void {
  if (!condition) throw new Error(message);
}

export function assertIncludes(
  haystack: string,
  needle: string,
  message = "Tekst niet gevonden",
): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${message}\n  gezocht: ${needle}\n  in: ${haystack}`);
  }
}
