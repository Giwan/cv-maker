import { assert, assertEquals } from "./assert.ts";
import { defaultQuestions } from "../src/questions.ts";
import { VALIDATION_ERROR } from "../src/constants/validation.ts";
import { validateConcept, validateQuestionSet } from "../src/validate.ts";

Deno.test("de standaardset is geldig", () => {
  const errors = validateQuestionSet(defaultQuestions());
  assertEquals(errors, []);
});

Deno.test("een dubbele qid is een fout", () => {
  const questions = defaultQuestions();
  questions.steps[0].questions.push({
    qid: "basics.name",
    type: "text",
    label: "Nog een naam",
    map: "basics.name",
  });
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) => error.code === VALIDATION_ERROR.qidNotUnique),
    "verwacht een uniciteitsfout",
  );
});

Deno.test("een onbekend type is een fout", () => {
  const questions = defaultQuestions();
  questions.steps[0].questions[0].type = "onbekend" as never;
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) => error.code === VALIDATION_ERROR.unknownQuestionType),
    "verwacht een typefout",
  );
});

Deno.test("een groep zonder vragen is een fout", () => {
  const questions = defaultQuestions();
  questions.steps[2].questions[0].questions = [];
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.groupQuestionRequired
    ),
    "verwacht een groeps fout",
  );
});

Deno.test("een ontbrekende map is een fout", () => {
  const questions = defaultQuestions();
  delete questions.steps[0].questions[0].map;
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) => error.path.endsWith(".map")),
    "verwacht een map-fout",
  );
});

Deno.test("een geldig concept levert geen fouten", () => {
  const errors = validateConcept({
    schemaVersion: 1,
    questionsId: "nl-standaard",
    questionsVersion: 1,
    answers: {},
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  });
  assertEquals(errors, []);
});

Deno.test("een concept zonder answers is een fout", () => {
  const errors = validateConcept({ schemaVersion: 1 });
  assert(errors.length > 0, "verwacht fouten");
});

Deno.test("required localised text must have content in the canonical locale", () => {
  const questions = defaultQuestions();
  questions.steps[0].title = { "nl-NL": " ", "en-GB": "Basics" };

  const errors = validateQuestionSet(questions);

  assert(
    errors.some((error) =>
      error.code === VALIDATION_ERROR.translationMissing &&
      error.path === "steps[0].title"
    ),
    "expected a canonical translation error",
  );
});

Deno.test("the set locale selects which translation is canonical", () => {
  const questions = defaultQuestions();
  questions.locale = "en-GB";
  questions.title = { "nl-NL": "", "en-GB": "English questions" };

  assertEquals(validateQuestionSet(questions), []);
});

Deno.test("optional question texts are validated in the canonical locale", () => {
  const questions = defaultQuestions();
  const question = questions.steps[0].questions[0];
  question.help = { "nl-NL": " ", "en-GB": "Help" };
  question.placeholder = { "nl-NL": " ", "en-GB": "Placeholder" };
  question.addLabel = { "nl-NL": " ", "en-GB": "Add" };
  question.example = { "nl-NL": " ", "en-GB": "Example" };

  const errors = validateQuestionSet(questions);
  const paths = errors
    .filter((error) => error.code === VALIDATION_ERROR.translationMissing)
    .map((error) => error.path);

  assertEquals(paths, [
    "steps[0].questions[0].help",
    "steps[0].questions[0].placeholder",
    "steps[0].questions[0].addLabel",
    "steps[0].questions[0].example",
  ]);
});
