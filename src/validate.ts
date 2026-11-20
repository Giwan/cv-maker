import type { Question, QuestionSet } from "./questions.ts";

export interface ValidationError {
  path: string;
  message: string;
}

const TYPES = new Set([
  "text",
  "textarea",
  "radio",
  "picklist",
  "period",
  "photo",
  "rating",
  "group",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateQuestion(
  question: unknown,
  path: string,
  seen: Set<string>,
  errors: ValidationError[],
): void {
  if (!isRecord(question)) {
    errors.push({ path, message: "Vraag moet een object zijn." });
    return;
  }
  const qid = question.qid;
  if (typeof qid !== "string" || qid.length === 0) {
    errors.push({ path: `${path}.qid`, message: "qid is verplicht." });
  } else if (seen.has(qid)) {
    errors.push({
      path: `${path}.qid`,
      message: `qid "${qid}" is niet uniek.`,
    });
  } else {
    seen.add(qid);
  }
  if (typeof question.type !== "string" || !TYPES.has(question.type)) {
    errors.push({
      path: `${path}.type`,
      message: `Onbekend vraagtype: ${String(question.type)}.`,
    });
  }
  if (typeof question.label !== "string" || question.label.length === 0) {
    errors.push({ path: `${path}.label`, message: "label is verplicht." });
  }
  if (question.type === "group") {
    if (!Array.isArray(question.questions) || question.questions.length === 0) {
      errors.push({
        path: `${path}.questions`,
        message: "Een groep heeft minstens één vraag.",
      });
    } else {
      // Child-qid's zijn uniek binnen hun eigen groep, niet wereldwijd.
      const childSeen = new Set<string>();
      question.questions.forEach((child, index) => {
        validateQuestion(
          child,
          `${path}.questions[${index}]`,
          childSeen,
          errors,
        );
      });
    }
  } else if (typeof question.map !== "string" || question.map.length === 0) {
    errors.push({
      path: `${path}.map`,
      message: "map is verplicht voor een niet-groep.",
    });
  }
  if (
    (question.type === "radio" || question.type === "picklist" ||
      question.type === "rating") &&
    (!Array.isArray(question.options) || question.options.length === 0)
  ) {
    errors.push({
      path: `${path}.options`,
      message: "Dit vraagtype heeft opties nodig.",
    });
  }
}

export function validateQuestionSet(value: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!isRecord(value)) {
    return [{ path: "", message: "Het vragenbestand moet een object zijn." }];
  }
  if (value.schemaVersion !== 1) {
    errors.push({
      path: "schemaVersion",
      message: "Verwacht schemaVersion 1.",
    });
  }
  if (typeof value.id !== "string" || value.id.length === 0) {
    errors.push({ path: "id", message: "id is verplicht." });
  }
  if (typeof value.version !== "number" || !Number.isInteger(value.version)) {
    errors.push({
      path: "version",
      message: "version moet een geheel getal zijn.",
    });
  }
  if (!Array.isArray(value.steps) || value.steps.length === 0) {
    errors.push({
      path: "steps",
      message: "steps moet een niet-lege lijst zijn.",
    });
    return errors;
  }
  const seen = new Set<string>();
  value.steps.forEach((step, stepIndex) => {
    const path = `steps[${stepIndex}]`;
    if (!isRecord(step)) {
      errors.push({ path, message: "Stap moet een object zijn." });
      return;
    }
    if (typeof step.id !== "string" || step.id.length === 0) {
      errors.push({ path: `${path}.id`, message: "id is verplicht." });
    }
    if (typeof step.title !== "string" || step.title.length === 0) {
      errors.push({ path: `${path}.title`, message: "title is verplicht." });
    }
    if (!Array.isArray(step.questions)) {
      errors.push({
        path: `${path}.questions`,
        message: "questions moet een lijst zijn.",
      });
      return;
    }
    step.questions.forEach((question, questionIndex) => {
      validateQuestion(
        question,
        `${path}.questions[${questionIndex}]`,
        seen,
        errors,
      );
    });
  });
  return errors;
}

export function validateConcept(value: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!isRecord(value)) {
    return [{ path: "", message: "Het concept moet een object zijn." }];
  }
  if (value.schemaVersion !== 1) {
    errors.push({
      path: "schemaVersion",
      message: "Verwacht schemaVersion 1.",
    });
  }
  if (typeof value.questionsId !== "string") {
    errors.push({ path: "questionsId", message: "questionsId is verplicht." });
  }
  if (typeof value.questionsVersion !== "number") {
    errors.push({
      path: "questionsVersion",
      message: "questionsVersion is verplicht.",
    });
  }
  if (!isRecord(value.answers)) {
    errors.push({ path: "answers", message: "answers moet een object zijn." });
  }
  return errors;
}

export function questionCount(questions: QuestionSet): number {
  let count = 0;
  const walk = (items: Question[]): void => {
    for (const item of items) {
      if (item.type === "group") {
        count += 1;
        walk(item.questions ?? []);
      } else {
        count += 1;
      }
    }
  };
  for (const step of questions.steps) walk(step.questions);
  return count;
}
