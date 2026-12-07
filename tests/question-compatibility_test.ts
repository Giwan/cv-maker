import { assert, assertEquals } from "./assert.ts";
import { fixtureConcept, fixtureQuestions } from "./char-pdf-fixtures.ts";
import {
  conceptUsingQuestionSet,
  isSameSetDifferentVersionCompatibility,
  isUnknownSetCompatibility,
  questionCompatibility,
} from "../src/application/question-compatibility.ts";
import { QUESTION_COMPATIBILITY_KIND } from "../src/constants/question-compatibility.ts";

Deno.test("question compatibility: the same id and version match exactly", () => {
  const questions = fixtureQuestions();

  assertEquals(
    questionCompatibility({
      id: questions.id,
      version: questions.version,
    }, questions),
    { kind: QUESTION_COMPATIBILITY_KIND.matching },
  );
});

Deno.test("question compatibility: same id with another version is informative rather than a conflict", () => {
  const questions = fixtureQuestions();
  const compatibility = questionCompatibility({
    id: questions.id,
    version: questions.version - 1,
  }, questions);

  assert(isSameSetDifferentVersionCompatibility(compatibility));
  assertEquals(compatibility, {
    kind: QUESTION_COMPATIBILITY_KIND.sameSetDifferentVersion,
    usedVersion: questions.version - 1,
    currentVersion: questions.version,
  });
});

Deno.test("question compatibility: another id is an explicit unknown-set conflict", () => {
  const questions = fixtureQuestions();
  const compatibility = questionCompatibility({
    id: "andere-set",
    version: questions.version,
  }, questions);

  assert(isUnknownSetCompatibility(compatibility));
  assertEquals(compatibility, {
    kind: QUESTION_COMPATIBILITY_KIND.unknownSet,
    usedId: "andere-set",
    currentId: questions.id,
  });
});

Deno.test("conceptUsingQuestionSet moves the draft to the active set while preserving all answers", () => {
  const concept = fixtureConcept();
  const questions = fixtureQuestions();
  questions.id = "actieve-set";
  questions.version = 99;
  const originalAnswers = JSON.stringify(concept.answers);

  const moved = conceptUsingQuestionSet(concept, questions);

  assertEquals(moved.questions, { id: "actieve-set", version: 99 });
  assertEquals(JSON.stringify(moved.answers), originalAnswers);
  assertEquals(concept.questions.id, "fixture-set");
});
