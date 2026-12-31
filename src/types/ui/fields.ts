import type {
  ARIA_ROLE,
  BUTTON_CLASS,
  BUTTON_TYPE,
} from "../../constants/ui.ts";
import type { ComponentChildren, RefObject } from "preact";
import type {
  CONDITIONAL_VISIBILITY_RULES,
  GROUP_FOCUS,
} from "../../constants/fields.ts";
import type { ObjectUrls, PhotoPort } from "../application.ts";
import type { ResolvedOption } from "../locale.ts";
import type { ResolvedQuestion } from "../questions.ts";
import type { CardTitleProps } from "./primitives.ts";

export type SetAnswer = (qid: string, value: unknown) => void;

export interface NameParts {
  first: string;
  last: string;
}

export type NamePart = keyof NameParts;

export interface AnswerFieldProps {
  question: ResolvedQuestion;
  value: unknown;
  onAnswer: SetAnswer;
  scope?: string;
  photo?: PhotoServices;
  contact?: boolean;
}

export type NameFieldProps = AnswerFieldProps;

export interface NameInputProps {
  id: string;
  label: string;
  iconPath: string;
  autocomplete: string;
  value: string;
  describedBy?: string;
  inputMode?: ResolvedQuestion["inputMode"];
  maxLength?: number;
  onInput: (event: Event) => void;
  onBlur: () => void;
}

export interface QuickAddProps {
  qid: string;
  value: string;
  maxLength?: number;
  onAnswer: SetAnswer;
}

export interface QuickAddSuggestionProps {
  suggestion: string;
  disabled: boolean;
  onSelect: (suggestion: string) => void;
}

export interface PhotoServices {
  port: PhotoPort;
  urls: ObjectUrls;
  photoHidden?: boolean;
  onPhotoHiddenChange?: (hidden: boolean) => void;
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
  inGroup?: boolean;
  contact?: boolean;
  span?: number;
  children: ComponentChildren;
}

export interface FieldTitleProps {
  question: ResolvedQuestion;
  titleId: string;
  hidden?: boolean;
  as?: CardTitleProps["as"];
}

export interface StandardCardHeadProps extends FieldTitleProps {
  filled: boolean;
  helpId: string;
}

export interface FieldCardHeaderProps extends StandardCardHeadProps {
  grouped: boolean;
  inGroup: boolean;
  contact?: boolean;
}

export interface ContactCardHeadProps extends FieldTitleProps {
  helpId: string;
}

export interface IconFieldLabelProps {
  id: string;
  label: string;
  iconPath: string;
}

export interface TextFieldLabelProps {
  question: ResolvedQuestion;
  inputId: string;
  contact?: boolean;
}

export interface CardCheckStatusProps {
  filled: boolean;
}

export interface FieldHelpProps {
  help?: string | null;
  id?: string;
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

export interface PhotoSummaryProps {
  visible: boolean;
  question: ResolvedQuestion;
  inputId: string;
  helpId: string;
}

export interface PhotoVisibilityButtonProps {
  visible: boolean;
  hidden: boolean;
  onToggle(): void;
}

export interface ChoosePhotoButtonProps {
  visible: boolean;
  id: string;
  onChoose(): void;
}

export interface StandardPhotoRemoveProps {
  visible: boolean;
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
  ariaLabel?: string;
  ariaLabelledby?: string;
  onSelect?: () => void;
  onToggle?: (checked: boolean) => void;
  onClickToggle?: () => void;
}

export type ButtonVariant = keyof typeof BUTTON_CLASS;

export type ButtonVariantProps = Omit<ButtonProps, "variant">;

export interface ButtonProps {
  type?: (typeof BUTTON_TYPE)[keyof typeof BUTTON_TYPE];
  id?: string;
  className?: string;
  variant?: ButtonVariant;
  iconPath?: string;
  iconSize?: number;
  label: string;
  ariaLabel?: string;
  ariaHaspopup?: typeof ARIA_ROLE.dialog;
  ariaPressed?: boolean;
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
  iconPath: string;
  endpoint: PeriodEndpointDraft;
  hidden?: boolean;
  onChange: (next: PeriodEndpointDraft) => void;
}

export interface PeriodHedenFieldProps {
  id: string;
  titleId: string;
  checked: boolean;
  onToggle: (checked: boolean) => void;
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
  columns: number;
  onWrite: GroupWriteAnswer;
}

export interface GroupChildRun {
  key: string;
  rowGroup?: string;
  questions: ResolvedQuestion[];
}

export interface GroupChildRunProps {
  run: GroupChildRun;
  entry: unknown;
  index: number;
  scope: string;
  columns: number;
  onWrite: GroupWriteAnswer;
}
