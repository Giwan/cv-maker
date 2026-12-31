import type {
  INPUT_MODE,
  QUESTION_TYPE,
  QUESTION_VARIANT,
  TRANSFORM,
} from "../constants/questions.ts";

export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];

export type Transform = (typeof TRANSFORM)[keyof typeof TRANSFORM];

export type QuestionInputMode = (typeof INPUT_MODE)[keyof typeof INPUT_MODE];

export type QuestionVariant =
  (typeof QUESTION_VARIANT)[keyof typeof QUESTION_VARIANT];
