import { questionsPath } from "../paths.ts";
import { defaultQuestions } from "../questions.ts";
import { readJson, writeJsonAtomic } from "../storage.ts";
import type { QuestionSet } from "../types/questions.ts";
import { validateQuestionSet } from "../validate.ts";

/** Gooit een leesbare fout als het vragenbestand niet klopt. */
function assertValidQuestionSet(questions: QuestionSet): void {
  const errors = validateQuestionSet(questions);
  if (errors.length > 0) {
    throw new Error(`Ongeldig vragenbestand: ${errors[0].message}`);
  }
}

/** Leest het bewaarde vragenbestand, of de standaardset als dat ontbreekt. */
export async function loadQuestions(): Promise<QuestionSet> {
  const stored = await readJson<QuestionSet>(questionsPath());
  if (stored && validateQuestionSet(stored).length === 0) return stored;
  return defaultQuestions();
}

export async function saveQuestions(questions: QuestionSet): Promise<void> {
  assertValidQuestionSet(questions);
  await writeJsonAtomic(questionsPath(), questions);
}
