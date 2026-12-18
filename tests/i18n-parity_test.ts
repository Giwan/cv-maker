import { assertEquals } from "./assert.ts";
import { missingDictionaryKeys } from "../src/locales/dictionary-parity.ts";

Deno.test("dictionary parity: a missing array entry is reported by index", () => {
  const reference = { options: ["one", "two", "three"] };
  const candidate = { options: ["one", "two"] };

  assertEquals(missingDictionaryKeys(reference, candidate), ["options[2]"]);
});

Deno.test("dictionary parity: a missing numeric leaf is reported", () => {
  const reference = { presentation: { columns: 2 } };
  const candidate = { presentation: {} };

  assertEquals(
    missingDictionaryKeys(reference, candidate),
    ["presentation.columns"],
  );
});

Deno.test("dictionary parity: a missing function leaf is reported", () => {
  const reference = { message: () => "ready" };
  const candidate = {};

  assertEquals(missingDictionaryKeys(reference, candidate), ["message"]);
});

Deno.test("dictionary parity: translated values and extra entries are accepted", () => {
  const reference = {
    options: ["one", "two"],
    columns: 2,
    message: () => "ready",
  };
  const candidate = {
    options: ["een", "twee", "extra"],
    columns: 3,
    message: () => "klaar",
    extra: "allowed",
  };

  assertEquals(missingDictionaryKeys(reference, candidate), []);
});
