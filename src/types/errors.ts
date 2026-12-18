import type { UI_ERROR } from "../constants/errors.ts";
import type { UiErrorParams } from "./locale.ts";

export type UiErrorCode = (typeof UI_ERROR)[keyof typeof UI_ERROR];

export interface CodedErrorDetail {
  code: UiErrorCode;
  params?: UiErrorParams;
  detail?: unknown;
}

export interface CodedError extends Error {
  code: UiErrorCode;
  params?: UiErrorParams;
  detail?: unknown;
}
