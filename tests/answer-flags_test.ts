import { assertEquals } from "./assert.ts";
import { ANSWER_NO, ANSWER_YES } from "../src/constants/answers.ts";
import { isNo, isYes } from "../src/answer-flags.ts";
import { fieldsOf } from "../src/pdf/resume-fields.ts";

Deno.test("isYes en isNo herkennen alleen hun eigen antwoord", () => {
  assertEquals([isYes(ANSWER_YES), isYes(ANSWER_NO), isYes(undefined)], [
    true,
    false,
    false,
  ]);
  assertEquals([isNo(ANSWER_NO), isNo(ANSWER_YES)], [true, false]);
});

Deno.test("fieldsOf geeft een record of een leeg record", () => {
  assertEquals(fieldsOf({ city: "Amsterdam" }), { city: "Amsterdam" });
  assertEquals(fieldsOf(undefined), {});
  assertEquals(fieldsOf("tekst"), {});
});
