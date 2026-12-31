import { assertEquals } from "./assert.ts";
import {
  ACCOUNT_BALANCE_ICON_PATH,
  WORKSPACE_PREMIUM_ICON_PATH,
} from "../src/constants/icons.ts";
import { resolveQuestionSet } from "../src/application/resolve-questions.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import type { Locale } from "../src/types/locale.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { defaultQuestions } from "../src/questions.ts";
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

function contactLabels(locale: Locale): string[] {
  const contact = resolveQuestionSet(defaultQuestions(), locale).steps[0];
  return contact.questions.slice(0, 2).map((question) => question.label);
}

Deno.test("defaultQuestions uses the Contact design labels in both locales", () => {
  assertEquals(contactLabels(DUTCH_LOCALE), [
    "Volledige naam",
    "Functietitel / kopregel",
  ]);
  assertEquals(contactLabels(BRITISH_ENGLISH_LOCALE), [
    "Full name",
    "Job title / headline",
  ]);
});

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

Deno.test("resolveQuestionSet: optional texts use the active locale before canonical fallback", () => {
  const set = setWithOption({ "nl-NL": "Ja", "en-GB": "Yes" });
  set.steps[0].intro = { "nl-NL": "Intro nl", "en-GB": "Intro en" };
  const question = set.steps[0].questions[0];
  question.help = { "nl-NL": "Hulptekst", "en-GB": "Help text" };
  question.placeholder = {
    "nl-NL": "Nederlandse invoer",
    "en-GB": "English input",
  };
  question.addLabel = { "nl-NL": "Toevoegen", "en-GB": "Add" };
  question.example = { "nl-NL": "Voorbeeld nl", "en-GB": "Example en" };

  const step = resolveQuestionSet(set, "en-GB").steps[0];
  const resolved = step.questions[0];

  assertEquals(step.intro, "Intro en");
  assertEquals(resolved.help, "Help text");
  assertEquals(resolved.placeholder, "English input");
  assertEquals(resolved.addLabel, "Add");
  assertEquals(resolved.example, "Example en");
});

function certificatesStep(locale: Locale) {
  const step = resolveQuestionSet(defaultQuestions(), locale).steps.find(
    (candidate) => candidate.id === "certificaten",
  );
  if (!step) throw new Error("certificates step ontbreekt in de standaardset");
  return step;
}

Deno.test("certificates step: English copy, labels, icons and child spans match the design", () => {
  const step = certificatesStep(BRITISH_ENGLISH_LOCALE);
  assertEquals(
    step.intro,
    "Certificates and courses that strengthen your application.",
  );
  const group = step.questions[0];
  assertEquals(group.columns, 3);
  assertEquals(
    group.questions?.map((child) => [child.label, child.span]),
    [
      ["Certificate or course name", 3],
      ["Issuing organisation", 2],
      ["Year", 1],
    ],
  );
  assertEquals(group.questions?.[0].icon, WORKSPACE_PREMIUM_ICON_PATH);
  assertEquals(group.questions?.[1].icon, ACCOUNT_BALANCE_ICON_PATH);
  assertEquals(group.questions?.[2].icon, undefined);
});

Deno.test("certificates step: Dutch copy mirrors the English design", () => {
  const step = certificatesStep(DUTCH_LOCALE);
  assertEquals(
    step.intro,
    "Certificaten en cursussen die je sollicitatie versterken.",
  );
  assertEquals(
    step.questions[0].questions?.map((child) => child.label),
    ["Naam certificaat of cursus", "Uitgevende organisatie", "Jaar"],
  );
});

Deno.test("defaultQuestions keeps Dutch as its canonical data locale", () => {
  assertEquals(defaultQuestions().locale, DUTCH_LOCALE);
});
