import type { BUTTON_CLASS, BUTTON_TYPE } from "../../constants/ui.ts";
import type { ComponentChildren, RefObject } from "preact";
import type {
  CONDITIONAL_VISIBILITY_RULES,
  GROUP_FOCUS,
} from "../../constants/fields.ts";
import type { ObjectUrls, PhotoPort } from "../application.ts";
import type { ResolvedOption } from "../locale.ts";
import type { ResolvedQuestion } from "../questions.ts";

export type SetAnswer = (qid: string, value: unknown) => void;

export interface AnswerFieldProps {
  question: ResolvedQuestion;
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
  question: ResolvedQuestion;
  filled: boolean;
  requiredError?: boolean;
  scope?: string;
  children: ComponentChildren;
}

export interface FieldHelpProps {
  help?: string | null;
}

export interface RequiredIndicationProps {
  question: ResolvedQuestion;
}

export interface RequiredFieldNoticeProps {
  visible: boolean;
}

export interface QuestionExampleProps {
  question: ResolvedQuestion;
}

export interface PicklistCustomFormProps {
  question: ResolvedQuestion;
  scope: string;
  onAdd(name: string): void;
}

export interface PicklistChoiceProps {
  option: ResolvedOption;
  id: string;
  checked: boolean;
  onToggle(checked: boolean): void;
}

export interface PicklistChoicesProps {
  question: ResolvedQuestion;
  scope: string;
  selected: string[];
  onSelect(option: string, checked: boolean): void;
}

export interface YearErrorProps {
  question: ResolvedQuestion;
  text: string;
  touched: boolean;
  id: string;
}

export interface PhotoPreviewState {
  file: string;
  url: string;
}

export interface PhotoPreviewProps {
  url: string | null;
}

export interface PhotoRemoveButtonProps {
  file: string | null;
  onRemove(): void;
}

export interface PhotoErrorProps {
  error: string | null;
  loadFailed: boolean;
  id: string;
}

export interface GroupAddButtonProps {
  canAdd: boolean;
  label: string;
  onAdd(): void;
}

export interface GroupRemoveDialogProps {
  removalIndex: number | null;
  itemLabel: string;
  onConfirm(): void;
  onCancel(): void;
}

export interface RatingClearButtonProps {
  visible: boolean;
  onClear(): void;
}

export interface RatingOptionProps {
  option: ResolvedOption;
  name: string;
  index: number;
  current: string;
  onChoose(value: string): void;
}

export interface RadioOptionProps {
  option: ResolvedOption;
  name: string;
  current: string;
  onChoose(value: string): void;
  onToggle(value: string): void;
}

export interface PlaceholderOptionProps {
  placeholder?: string;
}

export interface ChoiceInputProps {
  id?: string;
  name?: string;
  value?: string;
  checked: boolean;
  disabled?: boolean;
  ariaLabelledby?: string;
  onSelect?: () => void;
  onToggle?: (checked: boolean) => void;
  onClickToggle?: () => void;
}

export type TextButtonVariant = keyof typeof BUTTON_CLASS;

export type TextButtonVariantProps = Omit<TextButtonProps, "className">;

export interface TextButtonProps {
  type?: (typeof BUTTON_TYPE)[keyof typeof BUTTON_TYPE];
  id?: string;
  className?: string;
  variant?: TextButtonVariant;
  iconPath?: string;
  iconSize?: number;
  label: string;
  ariaLabel?: string;
  disabled?: boolean;
  current?: boolean;
  currentPage?: boolean;
  children?: ComponentChildren;
  buttonRef?: RefObject<HTMLButtonElement>;
  onClick?: () => void;
}

export interface PeriodEndpointDraft {
  month: string;
  year: string;
}

export interface PeriodDraft {
  van: PeriodEndpointDraft;
  tot: PeriodEndpointDraft;
  heden: boolean;
}

export interface PeriodEndpointFieldProps {
  baseId: string;
  titleId: string;
  label: string;
  endpoint: PeriodEndpointDraft;
  disabled?: boolean;
  onChange: (next: PeriodEndpointDraft) => void;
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
  child: ResolvedQuestion,
  value: unknown,
) => void;

export interface GroupInstanceProps {
  question: ResolvedQuestion;
  entry: unknown;
  index: number;
  scope: string;
  onWrite: GroupWriteAnswer;
  onRemove: (index: number) => void;
}

export interface GroupChildCardProps {
  child: ResolvedQuestion;
  entry: unknown;
  index: number;
  scope: string;
  onWrite: GroupWriteAnswer;
}
