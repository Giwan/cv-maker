import {
  FIELD_ERROR_SUFFIX,
  FIELD_HELP_SUFFIX,
  FIELD_ID_PREFIX,
  FIELD_LABEL_SUFFIX,
  FIELD_TITLE_ID_PREFIX,
  LAST_NAME_ID_SUFFIX,
} from "../../constants/fields.ts";
import { hasContent, hasMessage, isPresent } from "../../guards.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";

export function slug(value: unknown): string {
  return String(value).replace(/[^a-z0-9]/gi, "-");
}

export function fieldInputId(scope: string, qid: string): string {
  return `${FIELD_ID_PREFIX}-${scope}${slug(qid)}`;
}

export function lastNameInputId(firstNameId: string): string {
  return `${firstNameId}-${LAST_NAME_ID_SUFFIX}`;
}

export function fieldLabelId(inputId: string): string {
  return `${inputId}-${FIELD_LABEL_SUFFIX}`;
}

export function cardTitleId(scope: string, qid: string): string {
  return `${FIELD_TITLE_ID_PREFIX}-${scope}${slug(qid)}`;
}

export function fieldErrorId(scope: string, qid: string): string {
  return `${fieldInputId(scope, qid)}-${FIELD_ERROR_SUFFIX}`;
}

export function fieldHelpId(scope: string, qid: string): string {
  return `${fieldInputId(scope, qid)}-${FIELD_HELP_SUFFIX}`;
}

export function helpDescribedBy(
  question: ResolvedQuestion,
  scope: string,
): string | undefined {
  if (!hasMessage(question.help)) return undefined;
  return fieldHelpId(scope, question.qid);
}

export function describedBy(
  ...ids: (string | undefined)[]
): string | undefined {
  const present = ids.filter(isPresent);
  return hasContent(present) ? present.join(" ") : undefined;
}

export function prefixedFieldId(
  prefix: string,
  scope: string,
  key: string,
): string {
  return `${prefix}-${scope}${slug(key)}`;
}
