import { assert } from "./assert.ts";
import { isNonEmptyString, isString } from "../src/guards.ts";

Deno.test("isString: herkent alleen echte tekst", () => {
  assert(isString("hallo"));
  assert(isString(""));
  assert(!isString(42));
  assert(!isString(null));
  assert(!isString(undefined));
  assert(!isString({}));
});

Deno.test("isNonEmptyString: lege en ontbrekende tekst telt niet", () => {
  assert(isNonEmptyString("hallo"));
  assert(!isNonEmptyString(""));
  assert(!isNonEmptyString("   "));
  assert(!isNonEmptyString(42));
});
