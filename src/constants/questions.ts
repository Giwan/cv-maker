import { DUTCH_LOCALE } from "./locale.ts";

export const QUESTION_TYPE = {
  text: "text",
  textarea: "textarea",
  radio: "radio",
  select: "select",
  year: "year",
  date: "date",
  picklist: "picklist",
  period: "period",
  photo: "photo",
  rating: "rating",
  group: "group",
} as const;

export const QUESTION_TYPES = Object.values(QUESTION_TYPE);

export const OPTION_QUESTION_TYPES = [
  QUESTION_TYPE.radio,
  QUESTION_TYPE.select,
  QUESTION_TYPE.picklist,
  QUESTION_TYPE.rating,
];

export const TRANSFORM = {
  lines: "lines",
  skills: "skills",
} as const;

export const QUESTION_VARIANT = {
  switch: "switch",
} as const;

export const TRANSFORM_TYPES = Object.values(TRANSFORM);

export const QUESTION_EXPORT_KIND = "cv-maker-questions";

export const DEFAULT_QUESTION_SET_CANONICAL_LOCALE = DUTCH_LOCALE;

export const DEFAULT_QUESTION_SET_ID = "nl-standaard";

export const INPUT_MODE = {
  text: "text",
  tel: "tel",
  email: "email",
  url: "url",
} as const;
