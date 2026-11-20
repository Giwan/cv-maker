import { isRecord } from "./guards.ts";
import type { ValidationError } from "./types/validation.ts";

const KNOWN_TYPES = new Set([
  "text",
  "textarea",
  "radio",
  "select",
  "year",
  "date",
  "picklist",
  "period",
  "photo",
  "rating",
  "group",
]);

const OPTION_TYPES = new Set(["radio", "select", "picklist", "rating"]);

function addError(
  errors: ValidationError[],
  path: string,
  message: string,
): void {
  errors.push({ path, message });
}

// ---------------------------------------------------------------------------
// Vragen
// ---------------------------------------------------------------------------

function validateQid(
  question: Record<string, unknown>,
  path: string,
  seen: Set<string>,
  errors: ValidationError[],
): void {
  const qid = question.qid;
  if (typeof qid !== "string" || qid.length === 0) {
    addError(errors, `${path}.qid`, "qid is verplicht.");
  } else if (seen.has(qid)) {
    addError(errors, `${path}.qid`, `qid "${qid}" is niet uniek.`);
  } else {
    seen.add(qid);
  }
}

function validateQuestionType(
  question: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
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
  question: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
): void {
  if (typeof question.label !== "string" || question.label.length === 0) {
    addError(errors, `${path}.label`, "label is verplicht.");
  }
}

function validateMap(
  question: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
): void {
  if (question.type === "group") return;
  if (typeof question.map !== "string" || question.map.length === 0) {
    addError(errors, `${path}.map`, "map is verplicht voor een niet-groep.");
  }
}

function validateOptions(
  question: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
): void {
  if (typeof question.type !== "string" || !OPTION_TYPES.has(question.type)) {
    return;
  }
  if (!Array.isArray(question.options) || question.options.length === 0) {
    addError(errors, `${path}.options`, "Dit vraagtype heeft opties nodig.");
  }
}

function validateGroupChildren(
  question: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
): void {
  if (!Array.isArray(question.questions) || question.questions.length === 0) {
    addError(
      errors,
      `${path}.questions`,
      "Een groep heeft minstens één vraag.",
    );
    return;
  }
  // Child-qid's zijn uniek binnen hun eigen groep, niet wereldwijd.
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
  validateQid(question, path, seen, errors);
  validateQuestionType(question, path, errors);
  validateQuestionLabel(question, path, errors);
  if (question.type === "group") {
    validateGroupChildren(question, path, errors);
  } else {
    validateMap(question, path, errors);
  }
  validateOptions(question, path, errors);
}

// ---------------------------------------------------------------------------
// Stappen en verzameling
// ---------------------------------------------------------------------------

function validateStepMeta(
  step: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
): void {
  if (typeof step.id !== "string" || step.id.length === 0) {
    addError(errors, `${path}.id`, "id is verplicht.");
  }
  if (typeof step.title !== "string" || step.title.length === 0) {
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
  if (value.schemaVersion !== 1) {
    addError(errors, "schemaVersion", "Verwacht schemaVersion 1.");
  }
  if (typeof value.id !== "string" || value.id.length === 0) {
    addError(errors, "id", "id is verplicht.");
  }
  if (typeof value.version !== "number" || !Number.isInteger(value.version)) {
    addError(errors, "version", "version moet een geheel getal zijn.");
  }
}

export function validateQuestionSet(value: unknown): ValidationError[] {
  if (!isRecord(value)) {
    return [{ path: "", message: "Het vragenbestand moet een object zijn." }];
  }
  const errors: ValidationError[] = [];
  validateQuestionSetMeta(value, errors);
  if (!Array.isArray(value.steps) || value.steps.length === 0) {
    addError(errors, "steps", "steps moet een niet-lege lijst zijn.");
    return errors;
  }
  const seen = new Set<string>();
  value.steps.forEach((step, index) => {
    validateStep(step, index, seen, errors);
  });
  return errors;
}

// ---------------------------------------------------------------------------
// Concept
// ---------------------------------------------------------------------------

export function validateConcept(value: unknown): ValidationError[] {
  if (!isRecord(value)) {
    return [{ path: "", message: "Het concept moet een object zijn." }];
  }
  const errors: ValidationError[] = [];
  if (value.schemaVersion !== 1) {
    addError(errors, "schemaVersion", "Verwacht schemaVersion 1.");
  }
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
