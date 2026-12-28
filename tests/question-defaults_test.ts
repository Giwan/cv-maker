import { assertEquals } from "./assert.ts";
import {
  allowsCustomAnswers,
  allowsRepetition,
  hasSwitchVariant,
} from "../src/question-defaults.ts";
import { QUESTION_TYPE, QUESTION_VARIANT } from "../src/constants/questions.ts";
import type { Question } from "../src/types/questions.ts";

function question(extra: Partial<Question>): Question {
  return {
    qid: "vraag",
    type: QUESTION_TYPE.text,
    label: "Vraag",
    ...extra,
  };
}

Deno.test("question defaults: custom answers and repetition are enabled unless explicitly disabled", () => {
  assertEquals(allowsCustomAnswers(question({})), true);
  assertEquals(allowsCustomAnswers(question({ allowCustom: false })), false);
  assertEquals(allowsRepetition(question({})), true);
  assertEquals(allowsRepetition(question({ repeatable: false })), false);
});

Deno.test("question defaults: only the switch variant marks a question as a switch", () => {
  assertEquals(hasSwitchVariant(question({})), false);
  assertEquals(
    hasSwitchVariant(question({ variant: QUESTION_VARIANT.switch })),
    true,
  );
});
