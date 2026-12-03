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

export interface ChoiceInputProps {
  id: string;
  name?: string;
  value?: string;
  checked: boolean;
  disabled?: boolean;
  ariaLabelledby?: string;
  onSelect?: () => void;
  onToggle?: (checked: boolean) => void;
  onClickToggle?: () => void;
}

export interface TextButtonProps {
  type?: "button" | "submit";
  className?: string;
  iconPath?: string;
  iconSize?: number;
  label: string;
  onClick?: () => void;
}

export interface PeriodDraft {
  van: string;
  tot: string;
  heden: boolean;
}

export interface LocalMirror<T> {
  local: T;
  update: (local: T, reported: T) => void;
}
