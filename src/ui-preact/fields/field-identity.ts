import {
  FIELD_ERROR_SUFFIX,
  FIELD_ID_PREFIX,
  FIELD_TITLE_ID_PREFIX,
} from "../../constants/fields.ts";

export function slug(value: unknown): string {
  return String(value).replace(/[^a-z0-9]/gi, "-");
}

export function fieldInputId(scope: string, qid: string): string {
  return `${FIELD_ID_PREFIX}-${scope}${slug(qid)}`;
}

export function cardTitleId(scope: string, qid: string): string {
  return `${FIELD_TITLE_ID_PREFIX}-${scope}${slug(qid)}`;
}

export function fieldErrorId(scope: string, qid: string): string {
  return `${fieldInputId(scope, qid)}-${FIELD_ERROR_SUFFIX}`;
}

export function prefixedFieldId(
  prefix: string,
  scope: string,
  key: string,
): string {
  return `${prefix}-${scope}${slug(key)}`;
}
