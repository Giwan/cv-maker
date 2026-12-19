import { assert, assertEquals } from "./assert.ts";
import {
  localeCompletenessGaps,
  scaffoldSetLocale,
} from "../src/application/question-locales.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import type { QuestionSet } from "../src/types/questions.ts";

function setWithExample(): QuestionSet {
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
        qid: "test.summary",
        type: QUESTION_TYPE.textarea,
        label: { "nl-NL": "Profiel", "en-GB": "Profile" },
        map: "basics.summary",
        example: { "nl-NL": "Voorbeeldprofiel" },
      }],
    }],
  };
}

Deno.test("localeCompletenessGaps: a missing example translation is reported", () => {
  const gaps = localeCompletenessGaps(setWithExample());
  assert(
    gaps.some((gap) =>
      gap.field === "example" &&
      gap.path === "steps[0].questions[0].example"
    ),
    "verwacht een ontbrekende-voorbeeldmelding",
  );
});

Deno.test("scaffoldSetLocale: a new locale scaffolds the example text", () => {
  const set = setWithExample();
  set.locales = ["nl-NL"];
  scaffoldSetLocale(set, "en-GB");
  assertEquals(set.steps[0].questions[0].example, {
    "nl-NL": "Voorbeeldprofiel",
    "en-GB": "",
  });
});
