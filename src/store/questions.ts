import { hasContent, isEmpty } from "../guards.ts";
import { questionsPath } from "../paths.ts";
import { defaultQuestions } from "../questions.ts";
import { readJson, writeJsonAtomic } from "../storage.ts";
import type { QuestionSet } from "../types/questions.ts";
import { validateQuestionSet } from "../validate.ts";

function assertValidQuestionSet(questions: QuestionSet): void {
  const errors = validateQuestionSet(questions);
  if (hasContent(errors)) {
    throw new Error(`Ongeldig vragenbestand: ${errors[0].message}`);
  }
}

export async function loadQuestions(): Promise<QuestionSet> {
  const stored = await readJson<QuestionSet>(questionsPath());
  if (stored && isEmpty(validateQuestionSet(stored))) return stored;
  return defaultQuestions();
}

export async function saveQuestions(questions: QuestionSet): Promise<void> {
  assertValidQuestionSet(questions);
  await writeJsonAtomic(questionsPath(), questions);
}
