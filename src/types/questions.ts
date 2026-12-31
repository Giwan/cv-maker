import type { TemplateId } from "./template.ts";
import type { SCHEMA_VERSION } from "../constants/schema.ts";
import type { STEP_FILL_STATE } from "../constants/wizard.ts";
import type { Locale, LocalisedText, ResolvedOption } from "./locale.ts";
import type {
  QuestionInputMode,
  QuestionType,
  QuestionVariant,
  Transform,
} from "./question-types.ts";

export type {
  QuestionInputMode,
  QuestionType,
  QuestionVariant,
  Transform,
} from "./question-types.ts";

export interface QuestionVisibilityRule {
  dependsOn: string;
  hiddenWhen: string;
}

export interface Question {
  qid: string;
  type: QuestionType;
  label: LocalisedText;
  help?: LocalisedText;
  placeholder?: LocalisedText;
  required?: boolean;
  map?: string;
  options?: LocalisedText[];
  allowCustom?: boolean;
  repeatable?: boolean;
  min?: number;
  max?: number;
  addLabel?: LocalisedText;
  example?: LocalisedText;
  columns?: number;
  span?: number;
  inputMode?: QuestionInputMode;
  maxLength?: number;
  rows?: number;
  accept?: string[];
  maxBytes?: number;
  transform?: Transform;
  variant?: QuestionVariant;
  rowGroup?: string;
  icon?: string;
  visibility?: QuestionVisibilityRule;
  questions?: Question[];
}

export interface ResolvedQuestion extends
  Omit<
    Question,
    | "label"
    | "help"
    | "placeholder"
    | "addLabel"
    | "example"
    | "options"
    | "questions"
  > {
  label: string;
  help?: string;
  placeholder?: string;
  addLabel?: string;
  example?: string;
  options?: ResolvedOption[];
  questions?: ResolvedQuestion[];
}

export interface GroupQuestionOptions {
  qid: string;
  label: LocalisedText;
  map: string;
  addLabel: LocalisedText;
  max: number;
  questions: Question[];
  columns?: number;
}

export type QuestionSpec = Omit<Question, "map"> & { map?: string };

export interface Step {
  id: string;
  title: LocalisedText;
  intro?: LocalisedText;
  questions: Question[];
}

export interface ResolvedStep
  extends Omit<Step, "title" | "intro" | "questions"> {
  title: string;
  intro?: string;
  questions: ResolvedQuestion[];
}

export interface AnswerCheckQuestion {
  qid: string;
  type: QuestionType;
  required?: boolean;
  min?: number;
  max?: number;
  questions?: AnswerCheckQuestion[];
}

export type StepFillState =
  (typeof STEP_FILL_STATE)[keyof typeof STEP_FILL_STATE];

export interface QuestionSet {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  version: number;
  title: LocalisedText;
  locale: string;
  locales?: Locale[];
  updatedAt: string;
  steps: Step[];
}

export interface ResolvedQuestionSet
  extends Omit<QuestionSet, "title" | "steps"> {
  title: string;
  steps: ResolvedStep[];
}

export interface Concept {
  schemaVersion: typeof SCHEMA_VERSION;
  questions: { id: string; version: number };
  answers: Record<string, unknown>;
  ui: {
    lastStepId: string;
    templateId?: TemplateId;
    photoHidden?: boolean;
  };
  meta: {
    createdAt: string;
    updatedAt: string;
    appVersion: string;
  };
}
