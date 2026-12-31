import { DEFAULT_QUESTION_SET_CANONICAL_LOCALE } from "./constants/questions.ts";
import { CONCEPT_META_FIELDS, SCHEMA_VERSION } from "./constants/schema.ts";
import { VALIDATION_ERROR } from "./constants/validation.ts";
import { localeOrDefault } from "./locales.ts";
import { isGroup, isOptionQuestion, isQuestionType } from "./question-type.ts";
import {
  hasContent,
  isEmpty,
  isNonEmptyString,
  isPresent,
  isRecord,
  isString,
  orElse,
} from "./guards.ts";
import type { Locale } from "./types/locale.ts";
import type { ConceptFile } from "./types/session.ts";
import type {
  QuestionContext,
  ValidationError,
  ValidationErrorCode,
  ValidationErrorParams,
} from "./types/validation.ts";

const YEAR_PATTERN = /^\d{4}$/;

export function isYearFormat(value: unknown): boolean {
  return YEAR_PATTERN.test(String(orElse(value, "")).trim());
}

export function yearNumber(value: unknown): number {
  return Number(String(orElse(value, "")).trim());
}

function validationError(
  path: string,
  code: ValidationErrorCode,
  params?: ValidationErrorParams,
): ValidationError {
  return isPresent(params) ? { path, code, params } : { path, code };
}

function addError(
  errors: ValidationError[],
  path: string,
  code: ValidationErrorCode,
  params?: ValidationErrorParams,
): void {
  errors.push(validationError(path, code, params));
}

function canonicalLocaleOf(value: Record<string, unknown>): Locale {
  return localeOrDefault(value.locale, DEFAULT_QUESTION_SET_CANONICAL_LOCALE);
}

function validLocalisedText(
  text: unknown,
  canonical: Locale,
): boolean {
  if (isString(text)) return hasContent(text);
  if (!isRecord(text)) return false;
  const entries = Object.entries(text);
  if (!entries.every(([, value]) => isString(value))) return false;
  return isNonEmptyString(text[canonical]);
}

function validateLocalisedText(
  text: unknown,
  path: string,
  errors: ValidationError[],
  canonical: Locale,
): void {
  if (!validLocalisedText(text, canonical)) {
    addError(errors, path, VALIDATION_ERROR.translationMissing);
  }
}

function validateOptionalLocalisedText(
  text: unknown,
  path: string,
  errors: ValidationError[],
  canonical: Locale,
): void {
  if (text === undefined) return;
  validateLocalisedText(text, path, errors, canonical);
}

function validateSchemaVersion(
  value: Record<string, unknown>,
  errors: ValidationError[],
): void {
  if (value.schemaVersion !== SCHEMA_VERSION) {
    addError(errors, "schemaVersion", VALIDATION_ERROR.schemaVersion, {
      expected: SCHEMA_VERSION,
    });
  }
}

function validateQid(
  { question, path, errors }: QuestionContext,
  seen: Set<string>,
): void {
  const qid = question.qid;
  if (!isNonEmptyString(qid)) {
    addError(errors, `${path}.qid`, VALIDATION_ERROR.qidRequired);
  } else if (seen.has(qid)) {
    addError(errors, `${path}.qid`, VALIDATION_ERROR.qidNotUnique, { qid });
  } else {
    seen.add(qid);
  }
}

function validateQuestionType(
  { question, path, errors }: QuestionContext,
): void {
  if (!isQuestionType(question.type)) {
    addError(errors, `${path}.type`, VALIDATION_ERROR.unknownQuestionType, {
      type: String(question.type),
    });
  }
}

function validateQuestionLabel(
  { question, path, errors, canonical }: QuestionContext,
): void {
  validateLocalisedText(question.label, `${path}.label`, errors, canonical);
}

function validateQuestionTexts(
  { question, path, errors, canonical }: QuestionContext,
): void {
  validateOptionalLocalisedText(
    question.help,
    `${path}.help`,
    errors,
    canonical,
  );
  validateOptionalLocalisedText(
    question.placeholder,
    `${path}.placeholder`,
    errors,
    canonical,
  );
  validateOptionalLocalisedText(
    question.addLabel,
    `${path}.addLabel`,
    errors,
    canonical,
  );
  validateOptionalLocalisedText(
    question.example,
    `${path}.example`,
    errors,
    canonical,
  );
}

function validateMap({ question, path, errors }: QuestionContext): void {
  if (isGroup(question.type)) return;
  if (!isNonEmptyString(question.map)) {
    addError(errors, `${path}.map`, VALIDATION_ERROR.mapRequired);
  }
}

function validateOption(
  option: unknown,
  path: string,
  errors: ValidationError[],
  canonical: Locale,
): void {
  validateLocalisedText(option, path, errors, canonical);
}

function validateOptions(
  { question, path, errors, canonical }: QuestionContext,
): void {
  if (!isOptionQuestion(question.type)) return;
  if (!Array.isArray(question.options) || isEmpty(question.options)) {
    addError(errors, `${path}.options`, VALIDATION_ERROR.optionsRequired);
    return;
  }
  question.options.forEach((option, index) => {
    validateOption(option, `${path}.options[${index}]`, errors, canonical);
  });
}

function validateGroupChildren(
  { question, path, errors, canonical }: QuestionContext,
): void {
  if (!Array.isArray(question.questions) || isEmpty(question.questions)) {
    addError(
      errors,
      `${path}.questions`,
      VALIDATION_ERROR.groupQuestionRequired,
    );
    return;
  }
  const childSeen = new Set<string>();
  question.questions.forEach((child, index) => {
    validateQuestion(
      child,
      `${path}.questions[${index}]`,
      childSeen,
      errors,
      canonical,
    );
  });
}

function validateQuestion(
  question: unknown,
  path: string,
  seen: Set<string>,
  errors: ValidationError[],
  canonical: Locale,
): void {
  if (!isRecord(question)) {
    addError(errors, path, VALIDATION_ERROR.questionObject);
    return;
  }
  const context: QuestionContext = { question, path, errors, canonical };
  validateQid(context, seen);
  validateQuestionType(context);
  validateQuestionLabel(context);
  validateQuestionTexts(context);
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
  canonical: Locale,
): void {
  if (!isNonEmptyString(step.id)) {
    addError(errors, `${path}.id`, VALIDATION_ERROR.idRequired);
  }
  validateLocalisedText(step.title, `${path}.title`, errors, canonical);
  validateOptionalLocalisedText(step.intro, `${path}.intro`, errors, canonical);
}

function validateStep(
  step: unknown,
  stepIndex: number,
  seen: Set<string>,
  errors: ValidationError[],
  canonical: Locale,
): void {
  const path = `steps[${stepIndex}]`;
  if (!isRecord(step)) {
    addError(errors, path, VALIDATION_ERROR.stepObject);
    return;
  }
  validateStepMeta(step, path, errors, canonical);
  if (!Array.isArray(step.questions)) {
    addError(errors, `${path}.questions`, VALIDATION_ERROR.questionsList);
    return;
  }
  step.questions.forEach((question, index) => {
    validateQuestion(
      question,
      `${path}.questions[${index}]`,
      seen,
      errors,
      canonical,
    );
  });
}

function validateQuestionSetMeta(
  value: Record<string, unknown>,
  errors: ValidationError[],
  canonical: Locale,
): void {
  validateSchemaVersion(value, errors);
  if (!isNonEmptyString(value.id)) {
    addError(errors, "id", VALIDATION_ERROR.idRequired);
  }
  if (!isInteger(value.version)) {
    addError(errors, "version", VALIDATION_ERROR.versionInteger);
  }
  validateLocalisedText(value.title, "title", errors, canonical);
}

export function validateQuestionSet(value: unknown): ValidationError[] {
  if (!isRecord(value)) {
    return [validationError("", VALIDATION_ERROR.questionSetObject)];
  }
  const canonical = canonicalLocaleOf(value);
  const errors: ValidationError[] = [];
  validateQuestionSetMeta(value, errors, canonical);
  if (!Array.isArray(value.steps) || isEmpty(value.steps)) {
    addError(errors, "steps", VALIDATION_ERROR.stepsNonEmptyList);
    return errors;
  }
  const seen = new Set<string>();
  value.steps.forEach((step, index) => {
    validateStep(step, index, seen, errors, canonical);
  });
  return errors;
}

function isInteger(value: unknown): boolean {
  return typeof value === "number" && Number.isInteger(value);
}

function validateConceptQuestions(
  value: unknown,
  errors: ValidationError[],
): void {
  if (!isRecord(value)) {
    addError(errors, "questions", VALIDATION_ERROR.conceptObject);
    return;
  }
  if (!isNonEmptyString(value.id)) {
    addError(errors, "questions.id", VALIDATION_ERROR.questionsIdRequired);
  }
  if (!isInteger(value.version)) {
    addError(
      errors,
      "questions.version",
      VALIDATION_ERROR.questionsVersionRequired,
    );
  }
}

function isOptionalTemplateId(value: unknown): boolean {
  return !isPresent(value) || isNonEmptyString(value);
}

function isOptionalPhotoHidden(value: unknown): boolean {
  return !isPresent(value) || typeof value === "boolean";
}

function validateConceptUi(value: unknown, errors: ValidationError[]): void {
  if (!isRecord(value)) {
    addError(errors, "ui", VALIDATION_ERROR.conceptObject);
    return;
  }
  if (!isNonEmptyString(value.lastStepId)) {
    addError(errors, "ui.lastStepId", VALIDATION_ERROR.conceptObject);
  }
  if (!isOptionalTemplateId(value.templateId)) {
    addError(errors, "ui.templateId", VALIDATION_ERROR.conceptObject);
  }
  if (!isOptionalPhotoHidden(value.photoHidden)) {
    addError(errors, "ui.photoHidden", VALIDATION_ERROR.conceptObject);
  }
}

function validateConceptMeta(value: unknown, errors: ValidationError[]): void {
  if (!isRecord(value)) {
    addError(errors, "meta", VALIDATION_ERROR.conceptObject);
    return;
  }
  for (const field of CONCEPT_META_FIELDS) {
    if (!isNonEmptyString(value[field])) {
      addError(errors, `meta.${field}`, VALIDATION_ERROR.conceptObject);
    }
  }
}

export function validateConcept(value: unknown): ValidationError[] {
  if (!isRecord(value)) {
    return [validationError("", VALIDATION_ERROR.conceptObject)];
  }
  const errors: ValidationError[] = [];
  validateSchemaVersion(value, errors);
  validateConceptQuestions(value.questions, errors);
  if (!isRecord(value.answers)) {
    addError(errors, "answers", VALIDATION_ERROR.answersObject);
  }
  validateConceptUi(value.ui, errors);
  validateConceptMeta(value.meta, errors);
  return errors;
}

export function isValidConcept(value: unknown): value is ConceptFile {
  return isEmpty(validateConcept(value));
}
