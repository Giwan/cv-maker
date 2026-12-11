import type { Question } from "./types/questions.ts";

export function allowsCustomAnswers(question: Question): boolean {
  return question.allowCustom !== false;
}

export function allowsRepetition(question: Question): boolean {
  return question.repeatable !== false;
}
