import { assertEquals } from "./assert.ts";
import { resolveQuestionSet } from "../src/application/resolve-questions.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import type { QuestionSet } from "../src/types/questions.ts";

function setWithOption(option: Record<string, string>): QuestionSet {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: "test-set",
    version: 1,
    title: { "nl-NL": "Test", "en-GB": "Test" },
    locale: "nl-NL",
    locales: ["nl-NL", "en-GB"],
    updatedAt: "2026-01-01T00:00:00.000Z",
    steps: [{
      id: "test-step",
      title: { "nl-NL": "Test", "en-GB": "Test" },
      questions: [{
        qid: "test.choice",
        type: QUESTION_TYPE.radio,
        label: { "nl-NL": "Keuze", "en-GB": "Choice" },
        map: "test.choice",
        options: [option],
      }],
    }],
  };
}

Deno.test("resolveQuestionSet: option labels use the active locale", () => {
  const resolved = resolveQuestionSet(
    setWithOption({ "nl-NL": "Ja", "en-GB": "Yes" }),
    "en-GB",
  );
  assertEquals(resolved.steps[0].questions[0].options, [{
    value: "Ja",
    label: "Yes",
  }]);
});

Deno.test("resolveQuestionSet: option values never fall back across locales", () => {
  const resolved = resolveQuestionSet(
    setWithOption({ "nl-NL": "", "en-GB": "Yes" }),
    "en-GB",
  );
  assertEquals(resolved.steps[0].questions[0].options, [{
    value: "",
    label: "Yes",
  }]);
});
