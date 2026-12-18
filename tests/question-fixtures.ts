import { resolveQuestionSet } from "../src/application/resolve-questions.ts";
import { DEFAULT_QUESTION_SET_CANONICAL_LOCALE } from "../src/constants/questions.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import type {
  Question,
  QuestionSet,
  ResolvedQuestion,
} from "../src/types/questions.ts";

export function resolvedQuestion(question: Question): ResolvedQuestion {
  const set: QuestionSet = {
    schemaVersion: SCHEMA_VERSION,
    id: "test-set",
    version: 1,
    title: "Test",
    locale: DEFAULT_QUESTION_SET_CANONICAL_LOCALE,
    updatedAt: "2026-01-01T00:00:00.000Z",
    steps: [{ id: "test-step", title: "Test", questions: [question] }],
  };
  const resolved = resolveQuestionSet(
    set,
    DEFAULT_QUESTION_SET_CANONICAL_LOCALE,
  );
  const first = resolved.steps[0]?.questions[0];
  if (!first) throw new Error("testvraag kon niet worden opgelost");
  return first;
}
