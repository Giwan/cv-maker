import { assert, assertEquals } from "./assert.ts";
import { defaultQuestions } from "../src/questions.ts";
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
    errors.some((error) => error.message.includes("niet uniek")),
    "verwacht een uniciteitsfout",
  );
});

Deno.test("een onbekend type is een fout", () => {
  const questions = defaultQuestions();
  questions.steps[0].questions[0].type = "onbekend" as never;
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) => error.message.includes("Onbekend vraagtype")),
    "verwacht een typefout",
  );
});

Deno.test("een groep zonder vragen is een fout", () => {
  const questions = defaultQuestions();
  questions.steps[2].questions[0].questions = [];
  const errors = validateQuestionSet(questions);
  assert(
    errors.some((error) => error.message.includes("minstens één vraag")),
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
