import { assertEquals } from "./assert.ts";
import { MONTH_TOKENS } from "../src/constants/months.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import { periodReport } from "../src/ui-preact/fields/period-shape.ts";
import type { Question } from "../src/types/questions.ts";
import type { UiStrings } from "../src/types/locale.ts";

function monthValues(strings: UiStrings): readonly string[] {
  return strings.fields.monthOptions.map((option) => option.value);
}

Deno.test("month options derive their stored values from the central token list", () => {
  assertEquals(monthValues(UI_NL_NL), MONTH_TOKENS);
  assertEquals(monthValues(UI_EN_GB), MONTH_TOKENS);
});

Deno.test("period reports keep canonical month tokens independently of locale labels", () => {
  const question = resolvedQuestion({
    qid: "test.period",
    type: QUESTION_TYPE.period,
    label: "Period",
  } as Question);

  const report = periodReport(question, {
    van: { month: "12", year: "2020" },
    tot: { month: "", year: "" },
    heden: false,
  });

  assertEquals(report, { van: "2020-12", tot: "" });
});

Deno.test("period reports reject values outside the central month token list", () => {
  const question = resolvedQuestion({
    qid: "test.period",
    type: QUESTION_TYPE.period,
    label: "Period",
  } as Question);

  const report = periodReport(question, {
    van: { month: "13", year: "2020" },
    tot: { month: "", year: "" },
    heden: false,
  });

  assertEquals(report, { van: "2020", tot: "" });
});
