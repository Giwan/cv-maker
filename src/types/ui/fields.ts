import type { ComponentChildren } from "preact";
import type {
  CONDITIONAL_VISIBILITY_RULES,
  GROUP_FOCUS,
} from "../../constants/fields.ts";
import type { ObjectUrls, PhotoPort } from "../application.ts";
import type { Question } from "../questions.ts";

export type SetAnswer = (qid: string, value: unknown) => void;

export interface AnswerFieldProps {
  question: Question;
  value: unknown;
  onAnswer: SetAnswer;
  scope?: string;
  photo?: PhotoServices;
}

export interface PhotoServices {
  port: PhotoPort;
  urls: ObjectUrls;
}

export interface PhotoFieldProps extends AnswerFieldProps {
  photo: PhotoServices;
}

export interface ChosenFile {
  type: string;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface FieldCardProps {
  question: Question;
  filled: boolean;
  requiredError?: boolean;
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
  id?: string;
  className?: string;
  iconPath?: string;
  iconSize?: number;
  label: string;
  ariaLabel?: string;
  disabled?: boolean;
  current?: boolean;
  children?: ComponentChildren;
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

export type GroupFocusKind = (typeof GROUP_FOCUS)[keyof typeof GROUP_FOCUS];

export interface GroupFocusRequest {
  kind: GroupFocusKind;
  index?: number;
}

export type ConditionalVisibilityRule =
  (typeof CONDITIONAL_VISIBILITY_RULES)[number];

export type GroupEntry = Record<string, unknown>;

export type GroupWriteAnswer = (
  index: number,
  child: Question,
  value: unknown,
) => void;

export interface GroupInstanceProps {
  question: Question;
  entry: unknown;
  index: number;
  scope: string;
  onWrite: GroupWriteAnswer;
  onRemove: (index: number) => void;
}

export interface GroupChildCardProps {
  child: Question;
  entry: unknown;
  index: number;
  scope: string;
  onWrite: GroupWriteAnswer;
}
