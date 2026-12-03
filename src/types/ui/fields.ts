import type { ComponentChildren } from "preact";
import type { Question } from "../questions.ts";

export type SetAnswer = (qid: string, value: unknown) => void;

export interface AnswerFieldProps {
  question: Question;
  value: unknown;
  onAnswer: SetAnswer;
  scope?: string;
}

export interface FieldCardProps {
  question: Question;
  filled: boolean;
  scope?: string;
  children: ComponentChildren;
}
