import { codedError } from "./coded-error.ts";
import { VALIDATION_ERROR } from "./constants/validation.ts";
import { isPresent, isRecord, isString } from "./guards.ts";
import type { CodedError, UiErrorCode } from "./types/errors.ts";
import type {
  ValidationError,
  ValidationErrorCode,
  ValidationErrorParams,
} from "./types/validation.ts";

const VALIDATION_ERROR_CODES: readonly string[] = Object.values(
  VALIDATION_ERROR,
);

function isValidationErrorCode(value: unknown): value is ValidationErrorCode {
  return isString(value) && VALIDATION_ERROR_CODES.includes(value);
}

export function firstValidationError(
  errors: ValidationError[],
): ValidationError {
  return errors[0] ?? {
    path: "",
    code: VALIDATION_ERROR.unknown,
  };
}

export function validationFailureError(
  code: UiErrorCode,
  errors: ValidationError[],
): CodedError {
  const error = codedError(code);
  error.detail = firstValidationError(errors);
  return error;
}

function stringField(value: unknown): string | undefined {
  return isString(value) ? value : undefined;
}

function validParams(value: unknown): ValidationErrorParams | undefined {
  if (!isRecord(value)) return undefined;
  const expected = typeof value.expected === "number"
    ? value.expected
    : undefined;
  const qid = stringField(value.qid);
  const type = stringField(value.type);
  if (!isPresent(expected) && !isPresent(qid) && !isPresent(type)) {
    return undefined;
  }
  return {
    ...(isPresent(expected) ? { expected } : {}),
    ...(isPresent(qid) ? { qid } : {}),
    ...(isPresent(type) ? { type } : {}),
  };
}

function decodedValidationError(value: unknown): ValidationError | null {
  if (!isRecord(value)) return null;
  if (!isString(value.path) || !isValidationErrorCode(value.code)) {
    return null;
  }
  const params = validParams(value.params);
  return isPresent(params)
    ? { path: value.path, code: value.code, params }
    : { path: value.path, code: value.code };
}

export function validationErrorFromDetail(
  value: unknown,
): ValidationError | null {
  return decodedValidationError(value);
}
