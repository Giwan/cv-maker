import type { ComponentChildren } from "preact";
import type { Locale, LocalisedText } from "../locale.ts";
import type { Question, QuestionSet, Step } from "../questions.ts";
import type {
  QuestionEditorController,
  QuestionEditorPort,
  QuestionLocation,
} from "../editor.ts";
import type { TOAST_KIND } from "../../constants/ui.ts";

export type {
  QuestionEditorController,
  QuestionEditorPort,
  QuestionLocation,
} from "../editor.ts";

export type EditorToastKind = (typeof TOAST_KIND)[keyof typeof TOAST_KIND];

export interface EditorToast {
  kind: EditorToastKind;
  message: string;
}

export interface EditorAppProps {
  port: QuestionEditorPort | null;
}

export interface EditorToolbarProps {
  busy: boolean;
  onSave(): void;
  onExport(): void;
  onImport(file: File): void;
}

export interface EditorRemoveConfirmation {
  confirming: boolean;
  request(): void;
  confirm(): void;
  cancel(): void;
}

export interface EditorRemoveDialogProps {
  confirmation: EditorRemoveConfirmation;
  title: string;
  confirmLabel: string;
}

export interface EditorStepProps {
  step: Step;
  stepIndex: number;
  controller: QuestionEditorController;
}

export interface EditorQuestionProps {
  question: Question;
  location: QuestionLocation;
  controller: QuestionEditorController;
}

export interface EditorLocaleBarProps {
  questions: QuestionSet;
  controller: QuestionEditorController;
}

export interface AddLocaleSelectProps {
  locales: Locale[];
  onAdd(locale: string): void;
}

export interface ToastNoticeProps {
  toast?: EditorToast | null;
}

export interface AllowCustomToggleProps {
  question: Question;
  onChange(checked: boolean): void;
}

export interface GroupChildrenProps {
  visible: boolean;
  questions: Question[];
  location: QuestionLocation;
  controller: QuestionEditorController;
}

export interface EditorLocales {
  locales: Locale[];
  canonical: Locale;
}

export interface EditorLocalisedInputProps {
  label: string;
  text: LocalisedText | undefined;
  optional?: boolean;
  onChange(text: LocalisedText | undefined): void;
}

export interface EditorOptionRowProps {
  option: LocalisedText;
  index: number;
  locales: Locale[];
  canonical: Locale;
  onText(locale: Locale, value: string): void;
  onRemove(): void;
}

export interface EditorOptionLocaleInputProps {
  option: LocalisedText;
  index: number;
  locale: Locale;
  canonical: Locale;
  onText(locale: Locale, value: string): void;
}

export interface EditorLocaleFieldProps {
  locale: Locale;
  value: string;
  onText(locale: Locale, value: string): void;
}

export interface AddLocaleOptionProps {
  locale: Locale;
}

export interface LocaleChipProps {
  locale: Locale;
  canonicalLocale: Locale;
}

export interface EditorOptionsInputProps {
  options: LocalisedText[];
  onChange(options: LocalisedText[]): void;
}

export interface EditorOptionKeyState {
  keys: string[];
  append(): void;
  removeAt(index: number): void;
}

export interface EditorSelectOption {
  value: string;
  label: string;
}

export interface EditorFieldProps {
  label: string;
  children: ComponentChildren;
}

export type EditorGridProps = {
  children: ComponentChildren;
};

export interface EditorInputProps {
  label: string;
  value: string;
  onInput(value: string): void;
}

export interface EditorCheckboxProps {
  label: string;
  checked: boolean;
  onChange(checked: boolean): void;
}

export interface EditorSelectInputProps {
  label: string;
  value: string;
  options: EditorSelectOption[];
  onChange(value: string): void;
}

export type EditorMetaProps = {
  children: ComponentChildren;
};
