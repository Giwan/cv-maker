import { assert, assertEquals } from "./assert.ts";
import { TRANSFORM_TYPES } from "../src/constants/questions.ts";
import { isTransform } from "../src/question-transform.ts";

Deno.test("isTransform: accepts every declared transform", () => {
  for (const value of TRANSFORM_TYPES) {
    assert(isTransform(value), `expected ${value} to be a transform`);
  }
});

Deno.test("isTransform: rejects unknown strings and non-string values", () => {
  assertEquals(isTransform("uppercase"), false);
  assertEquals(isTransform(""), false);
  assertEquals(isTransform(null), false);
  assertEquals(isTransform(undefined), false);
  assertEquals(isTransform(42), false);
  assertEquals(isTransform({ lines: true }), false);
  assertEquals(isTransform(["lines"]), false);
});
