import {
  OPTION_QUESTION_TYPES,
  QUESTION_TYPE,
  TRANSFORM_TYPES,
} from "./constants/questions.ts";
import { isString } from "./guards.ts";
import type { Transform } from "./types/question-types.ts";

function isType(type: unknown, expected: string): boolean {
  return type === expected;
}

export const isText = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.text);

export const isTextarea = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.textarea);

export const isRadio = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.radio);

export const isSelect = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.select);

export const isYear = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.year);

export const isDate = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.date);

export const isPicklist = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.picklist);

export const isPeriod = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.period);

export const isPhoto = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.photo);

export const isRating = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.rating);

export const isGroup = (type: unknown): boolean =>
  isType(type, QUESTION_TYPE.group);

const OPTION_TYPES = new Set<string>(OPTION_QUESTION_TYPES);

export const isOptionQuestion = (type: unknown): boolean =>
  isString(type) && OPTION_TYPES.has(type);

const TRANSFORM_TYPE_SET = new Set<string>(TRANSFORM_TYPES);

export const isTransform = (value: unknown): value is Transform =>
  isString(value) && TRANSFORM_TYPE_SET.has(value);
