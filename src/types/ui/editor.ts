import type { ComponentChildren } from "preact";
import type { Question, Step } from "../questions.ts";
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

export interface EditorSelectOption {
  value: string;
  label: string;
}

export interface EditorFieldProps {
  label: string;
  children: ComponentChildren;
}
