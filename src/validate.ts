import { QUESTION_TYPES } from "./constants/questions.ts";
import { SCHEMA_VERSION } from "./constants/schema.ts";
import { isGroup, isOptionQuestion } from "./question-type.ts";
import { isEmpty, isRecord } from "./guards.ts";
import type { QuestionContext, ValidationError } from "./types/validation.ts";

const KNOWN_TYPES = new Set<string>(QUESTION_TYPES);
const YEAR_PATTERN = /^\d{4}$/;

export function isYearFormat(value: unknown): boolean {
  return YEAR_PATTERN.test(String(value ?? "").trim());
}

export function yearNumber(value: unknown): number {
  return Number(String(value ?? "").trim());
}

function addError(
  errors: ValidationError[],
  path: string,
  message: string,
): void {
  errors.push({ path, message });
}

function validateSchemaVersion(
  value: Record<string, unknown>,
  errors: ValidationError[],
): void {
  if (value.schemaVersion !== SCHEMA_VERSION) {
    addError(
      errors,
      "schemaVersion",
      `Verwacht schemaVersion ${SCHEMA_VERSION}.`,
    );
  }
}

function validateQid(
  { question, path, errors }: QuestionContext,
  seen: Set<string>,
): void {
  const qid = question.qid;
  if (typeof qid !== "string" || isEmpty(qid)) {
    addError(errors, `${path}.qid`, "qid is verplicht.");
  } else if (seen.has(qid)) {
    addError(errors, `${path}.qid`, `qid "${qid}" is niet uniek.`);
  } else {
    seen.add(qid);
  }
}

function validateQuestionType(
  { question, path, errors }: QuestionContext,
): void {
  if (typeof question.type !== "string" || !KNOWN_TYPES.has(question.type)) {
    addError(
      errors,
      `${path}.type`,
      `Onbekend vraagtype: ${String(question.type)}.`,
    );
  }
}

function validateQuestionLabel(
  { question, path, errors }: QuestionContext,
): void {
  if (typeof question.label !== "string" || isEmpty(question.label)) {
    addError(errors, `${path}.label`, "label is verplicht.");
  }
}

function validateMap({ question, path, errors }: QuestionContext): void {
  if (isGroup(question.type)) return;
  if (typeof question.map !== "string" || isEmpty(question.map)) {
    addError(errors, `${path}.map`, "map is verplicht voor een niet-groep.");
  }
}

function validateOptions({ question, path, errors }: QuestionContext): void {
  if (!isOptionQuestion(question.type)) return;
  if (!Array.isArray(question.options) || isEmpty(question.options)) {
    addError(errors, `${path}.options`, "Dit vraagtype heeft opties nodig.");
  }
}

function validateGroupChildren(
  { question, path, errors }: QuestionContext,
): void {
  if (!Array.isArray(question.questions) || isEmpty(question.questions)) {
    addError(
      errors,
      `${path}.questions`,
      "Een groep heeft minstens één vraag.",
    );
    return;
  }
  const childSeen = new Set<string>();
  question.questions.forEach((child, index) => {
    validateQuestion(child, `${path}.questions[${index}]`, childSeen, errors);
  });
}

function validateQuestion(
  question: unknown,
  path: string,
  seen: Set<string>,
  errors: ValidationError[],
): void {
  if (!isRecord(question)) {
    addError(errors, path, "Vraag moet een object zijn.");
    return;
  }
  const context: QuestionContext = { question, path, errors };
  validateQid(context, seen);
  validateQuestionType(context);
  validateQuestionLabel(context);
  if (isGroup(question.type)) {
    validateGroupChildren(context);
  } else {
    validateMap(context);
  }
  validateOptions(context);
}

function validateStepMeta(
  step: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
): void {
  if (typeof step.id !== "string" || isEmpty(step.id)) {
    addError(errors, `${path}.id`, "id is verplicht.");
  }
  if (typeof step.title !== "string" || isEmpty(step.title)) {
    addError(errors, `${path}.title`, "title is verplicht.");
  }
}

function validateStep(
  step: unknown,
  stepIndex: number,
  seen: Set<string>,
  errors: ValidationError[],
): void {
  const path = `steps[${stepIndex}]`;
  if (!isRecord(step)) {
    addError(errors, path, "Stap moet een object zijn.");
    return;
  }
  validateStepMeta(step, path, errors);
  if (!Array.isArray(step.questions)) {
    addError(errors, `${path}.questions`, "questions moet een lijst zijn.");
    return;
  }
  step.questions.forEach((question, index) => {
    validateQuestion(question, `${path}.questions[${index}]`, seen, errors);
  });
}

function validateQuestionSetMeta(
  value: Record<string, unknown>,
  errors: ValidationError[],
): void {
  validateSchemaVersion(value, errors);
  if (typeof value.id !== "string" || isEmpty(value.id)) {
    addError(errors, "id", "id is verplicht.");
  }
  if (typeof value.version !== "number" || !Number.isInteger(value.version)) {
    addError(errors, "version", "version moet een geheel getal zijn.");
  }
}

export function firstValidationMessage(errors: ValidationError[]): string {
  return errors[0]?.message ?? "Onbekende validatiefout.";
}

export function validateQuestionSet(value: unknown): ValidationError[] {
  if (!isRecord(value)) {
    return [{ path: "", message: "Het vragenbestand moet een object zijn." }];
  }
  const errors: ValidationError[] = [];
  validateQuestionSetMeta(value, errors);
  if (!Array.isArray(value.steps) || isEmpty(value.steps)) {
    addError(errors, "steps", "steps moet een niet-lege lijst zijn.");
    return errors;
  }
  const seen = new Set<string>();
  value.steps.forEach((step, index) => {
    validateStep(step, index, seen, errors);
  });
  return errors;
}

export function validateConcept(value: unknown): ValidationError[] {
  if (!isRecord(value)) {
    return [{ path: "", message: "Het concept moet een object zijn." }];
  }
  const errors: ValidationError[] = [];
  validateSchemaVersion(value, errors);
  if (typeof value.questionsId !== "string") {
    addError(errors, "questionsId", "questionsId is verplicht.");
  }
  if (typeof value.questionsVersion !== "number") {
    addError(errors, "questionsVersion", "questionsVersion is verplicht.");
  }
  if (!isRecord(value.answers)) {
    addError(errors, "answers", "answers moet een object zijn.");
  }
  return errors;
}
