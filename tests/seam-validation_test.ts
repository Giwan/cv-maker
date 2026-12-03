import { assert, assertEquals } from "./assert.ts";
import {
  hasGroupAnswerContent,
  isAnswerFilled,
  isPeriodAnswerFilled,
  isPicklistAnswerFilled,
  isPresentMarker,
  isYearAnswerComplete,
  isYearInputValid,
} from "../src/application/answer-validation.ts";
import {
  hasMissingRequiredQuestions,
  missingRequiredQuestions,
} from "../src/application/step-validation.ts";
import { PRESENT } from "../src/constants/answers.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import type { Clock } from "../src/types/clock.ts";
import type { Question, Step } from "../src/types/questions.ts";

const fixedClock: Clock = {
  now: () => new Date("2026-02-03T04:05:06.000Z"),
};

function question(type: string, extra: Partial<Question> = {}): Question {
  return {
    qid: "test",
    type: type as Question["type"],
    label: "Test",
    map: "test",
    ...extra,
  };
}

const groupQuestion = () =>
  question(QUESTION_TYPE.group, {
    questions: [
      question("text", { qid: "name" }),
      question("text", { qid: "role" }),
    ],
  });

Deno.test("group validation: content in any child of any entry counts as filled", () => {
  const subject = groupQuestion();

  assertEquals(hasGroupAnswerContent(subject, null), false);
  assertEquals(hasGroupAnswerContent(subject, []), false);
  assertEquals(hasGroupAnswerContent(subject, [{}]), false);
  assertEquals(hasGroupAnswerContent(subject, [{ name: "   " }]), false);
  assertEquals(hasGroupAnswerContent(subject, [{ name: "Ada" }]), true);
  assertEquals(hasGroupAnswerContent(subject, [{}, { role: "Bakker" }]), true);
  assertEquals(hasGroupAnswerContent(subject, [{ name: 0 }]), true);
});

Deno.test("period validation: van alone counts as filled, matching the legacy completion quirk", () => {
  assertEquals(isPeriodAnswerFilled(null), false);
  assertEquals(isPeriodAnswerFilled({}), false);
  assertEquals(isPeriodAnswerFilled({ van: "", tot: "" }), false);
  assertEquals(isPeriodAnswerFilled({ van: "2020-01-01", tot: "" }), true);
  assertEquals(isPeriodAnswerFilled({ van: "2020", tot: "onbekend" }), true);
});

Deno.test("period validation: heden is a recognised sentinel but does not replace van", () => {
  assert(isPresentMarker(PRESENT));
  assertEquals(isPresentMarker("2020-01-01"), false);
  assertEquals(isPeriodAnswerFilled({ van: "", tot: PRESENT }), false);
  assertEquals(isPeriodAnswerFilled({ van: "2020-01-01", tot: PRESENT }), true);
});

Deno.test("picklist validation: any non-empty array counts, including custom values", () => {
  assertEquals(isPicklistAnswerFilled(null), false);
  assertEquals(isPicklistAnswerFilled([]), false);
  assertEquals(isPicklistAnswerFilled(["Amsterdam"]), true);
  assertEquals(isPicklistAnswerFilled(["Eigen optie"]), true);
  assertEquals(isPicklistAnswerFilled("Amsterdam"), false);
});

Deno.test("year completion validation: exactly four digits with only explicit question bounds", () => {
  const subject = question(QUESTION_TYPE.year);

  assertEquals(isYearAnswerComplete(subject, ""), false);
  assertEquals(isYearAnswerComplete(subject, "202"), false);
  assertEquals(isYearAnswerComplete(subject, "2024"), true);
  assertEquals(isYearAnswerComplete(subject, 2024), true);
  assertEquals(isYearAnswerComplete(subject, "0000"), true);
  assertEquals(
    isYearAnswerComplete(question(QUESTION_TYPE.year, { min: 2000 }), "1999"),
    false,
  );
  assertEquals(
    isYearAnswerComplete(question(QUESTION_TYPE.year, { max: 2010 }), "2011"),
    false,
  );
  assertEquals(
    isYearAnswerComplete(
      question(QUESTION_TYPE.year, { min: 2000, max: 2010 }),
      "2005",
    ),
    true,
  );
});

Deno.test("year input validation: empty is valid and the default range uses the injected clock", () => {
  const subject = question(QUESTION_TYPE.year);

  assertEquals(isYearInputValid(subject, "", fixedClock), true);
  assertEquals(isYearInputValid(subject, "202", fixedClock), false);
  assertEquals(isYearInputValid(subject, "1949", fixedClock), false);
  assertEquals(isYearInputValid(subject, "1950", fixedClock), true);
  assertEquals(isYearInputValid(subject, "2032", fixedClock), true);
  assertEquals(isYearInputValid(subject, "2033", fixedClock), false);
});

Deno.test("year input validation: question min and max override the default range", () => {
  const subject = question(QUESTION_TYPE.year, { min: 2000, max: 2010 });

  assertEquals(isYearInputValid(subject, "1999", fixedClock), false);
  assertEquals(isYearInputValid(subject, "2000", fixedClock), true);
  assertEquals(isYearInputValid(subject, "2010", fixedClock), true);
  assertEquals(isYearInputValid(subject, "2011", fixedClock), false);
});

Deno.test("isAnswerFilled dispatches by question type with the legacy semantics", () => {
  assertEquals(
    isAnswerFilled(groupQuestion(), [{ name: "Ada" }]),
    true,
  );
  assertEquals(
    isAnswerFilled(question(QUESTION_TYPE.period), { van: "2020", tot: "" }),
    true,
  );
  assertEquals(
    isAnswerFilled(question(QUESTION_TYPE.picklist), ["A"]),
    true,
  );
  assertEquals(
    isAnswerFilled(question(QUESTION_TYPE.year), "202"),
    false,
  );
  assertEquals(isAnswerFilled(question(QUESTION_TYPE.text), "Tekst"), true);
  assertEquals(isAnswerFilled(question(QUESTION_TYPE.text), "  "), false);
  assertEquals(isAnswerFilled(question(QUESTION_TYPE.text), false), true);
});

Deno.test("step validation: only top-level required questions with incomplete answers are reported", () => {
  const requiredName = question(QUESTION_TYPE.text, {
    qid: "naam",
    required: true,
  });
  const optionalCity = question(QUESTION_TYPE.text, { qid: "stad" });
  const requiredYear = question(QUESTION_TYPE.year, {
    qid: "jaar",
    required: true,
    min: 2000,
  });
  const step: Step = {
    id: "teststap",
    title: "Teststap",
    questions: [requiredName, optionalCity, requiredYear],
  };

  assertEquals(
    missingRequiredQuestions(step, {}).map((item) => item.qid),
    ["naam", "jaar"],
  );
  assertEquals(hasMissingRequiredQuestions(step, { naam: "Ada" }), true);
  assertEquals(
    hasMissingRequiredQuestions(step, { naam: "Ada", jaar: "1999" }),
    true,
  );
  assertEquals(
    hasMissingRequiredQuestions(step, { naam: "Ada", jaar: "2005" }),
    false,
  );
});
