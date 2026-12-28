import { assert, assertEquals } from "./assert.ts";
import {
  HELP_OUTLINE_ICON_PATH,
  SCHOOL_ICON_PATH,
} from "../src/constants/icons.ts";
import { QUESTION_TYPE, QUESTION_TYPES } from "../src/constants/questions.ts";
import { defaultQuestions } from "../src/questions.ts";
import {
  questionIconPath,
  questionTypeIconPath,
  stepIconPath,
} from "../src/ui-preact/question-icons.ts";

Deno.test("elk vraagtype heeft een eigen pictogram", () => {
  const paths = QUESTION_TYPES.map((type) => questionTypeIconPath(type));
  for (const path of paths) {
    assert(path.length > 0, "pictogrampad ontbreekt");
  }
  assertEquals(
    new Set(paths).size,
    QUESTION_TYPES.length,
    "vraagtypes delen een pictogram",
  );
});

Deno.test("een onbekend vraagtype toont het help-pictogram", () => {
  assertEquals(questionTypeIconPath("onbekend"), HELP_OUTLINE_ICON_PATH);
});

Deno.test("een eigen vraagpictogram wint van het typepictogram", () => {
  assertEquals(
    questionIconPath({ type: QUESTION_TYPE.radio, icon: SCHOOL_ICON_PATH }),
    SCHOOL_ICON_PATH,
  );
});

Deno.test("zonder eigen pictogram geldt het typepictogram", () => {
  assertEquals(
    questionIconPath({ type: QUESTION_TYPE.radio }),
    questionTypeIconPath(QUESTION_TYPE.radio),
  );
});

Deno.test("elke standaardstap heeft een eigen pictogram", () => {
  const steps = defaultQuestions().steps;
  const paths = steps.map((step) => stepIconPath(step.id));
  for (const path of paths) {
    assert(path.length > 0, "stappictogram ontbreekt");
  }
  assertEquals(
    new Set(paths).size,
    steps.length,
    "stappen delen een pictogram",
  );
});

Deno.test("een onbekende stap toont het help-pictogram", () => {
  assertEquals(stepIconPath("onbekende-stap"), HELP_OUTLINE_ICON_PATH);
});
