import { assertEquals } from "./assert.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import { stepFillState } from "../src/application/step-validation.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { STEP_FILL_STATE } from "../src/constants/wizard.ts";
import type {
  Question,
  ResolvedQuestion,
  ResolvedStep,
} from "../src/types/questions.ts";

function question(
  qid: string,
  extra: Partial<Question> = {},
): ResolvedQuestion {
  return resolvedQuestion({
    qid,
    type: QUESTION_TYPE.text,
    label: qid,
    ...extra,
  } as Question);
}

function stepOf(questions: ResolvedQuestion[]): ResolvedStep {
  return { id: "test", title: "Test", questions };
}

const REQUIRED = question("req", { required: true });
const OPTIONAL_A = question("optA");
const OPTIONAL_B = question("optB");

Deno.test("step fill state: a step without questions shows no indicator", () => {
  assertEquals(stepFillState(stepOf([]), {}), STEP_FILL_STATE.none);
});

Deno.test("step fill state: a missing required answer keeps the step unmarked", () => {
  const step = stepOf([REQUIRED, OPTIONAL_A]);

  assertEquals(stepFillState(step, {}), STEP_FILL_STATE.none);
  assertEquals(
    stepFillState(step, { optA: "ingevuld" }),
    STEP_FILL_STATE.none,
  );
});

Deno.test("step fill state: required answers filled marks the step required", () => {
  const step = stepOf([REQUIRED, OPTIONAL_A, OPTIONAL_B]);

  assertEquals(
    stepFillState(step, { req: "ingevuld" }),
    STEP_FILL_STATE.required,
  );
});

Deno.test("step fill state: every answer filled marks the step full", () => {
  const step = stepOf([REQUIRED, OPTIONAL_A]);

  assertEquals(
    stepFillState(step, { req: "ingevuld", optA: "ingevuld" }),
    STEP_FILL_STATE.full,
  );
});

Deno.test("step fill state: an untouched optional-only step shows no indicator", () => {
  const step = stepOf([OPTIONAL_A, OPTIONAL_B]);

  assertEquals(stepFillState(step, {}), STEP_FILL_STATE.none);
});

Deno.test("step fill state: partial optional answers mark the step required", () => {
  const step = stepOf([OPTIONAL_A, OPTIONAL_B]);

  assertEquals(
    stepFillState(step, { optA: "ingevuld" }),
    STEP_FILL_STATE.required,
  );
});

Deno.test("step fill state: all optional answers filled marks the step full", () => {
  const step = stepOf([OPTIONAL_A, OPTIONAL_B]);

  assertEquals(
    stepFillState(step, { optA: "een", optB: "twee" }),
    STEP_FILL_STATE.full,
  );
});

Deno.test("step fill state: a group answer with content counts as filled", () => {
  const group = question("work", {
    type: QUESTION_TYPE.group,
    questions: [
      { qid: "position", type: QUESTION_TYPE.text, label: "Functie" },
    ],
  });
  const step = stepOf([group]);

  assertEquals(stepFillState(step, {}), STEP_FILL_STATE.none);
  assertEquals(
    stepFillState(step, { work: [{ position: "Developer" }] }),
    STEP_FILL_STATE.full,
  );
});
