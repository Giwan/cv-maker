import { UI_ERROR } from "./constants/errors.ts";
import { isError, isPresent, isRecord, isString } from "./guards.ts";
import type {
  CodedError,
  CodedErrorDetail,
  UiErrorCode,
} from "./types/errors.ts";
import type { UiErrorParams } from "./types/locale.ts";

const UI_ERROR_CODES: readonly string[] = Object.values(UI_ERROR);

export function isUiErrorCode(value: unknown): value is UiErrorCode {
  return isString(value) && UI_ERROR_CODES.includes(value);
}

export function codedError(
  code: UiErrorCode,
  params?: UiErrorParams,
): CodedError {
  return Object.assign(new Error(code), {
    code,
    ...(isPresent(params) ? { params } : {}),
  });
}

function errorParams(value: unknown): UiErrorParams | undefined {
  if (!isRecord(value)) return undefined;
  if (!isString(value.detail)) return undefined;
  return { detail: value.detail };
}

function isCodedErrorCandidate(
  cause: unknown,
): cause is Error & Record<string, unknown> {
  return isError(cause) && isRecord(cause);
}

export function codedErrorDetail(
  cause: unknown,
): CodedErrorDetail | null {
  if (!isCodedErrorCandidate(cause)) return null;
  const code = cause.code;
  if (!isUiErrorCode(code)) return null;
  const detail = cause.detail;
  return {
    code,
    params: errorParams(cause.params),
    ...(isPresent(detail) ? { detail } : {}),
  };
}
