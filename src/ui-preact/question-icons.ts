import {
  ACCOUNT_CIRCLE_ICON_PATH,
  ARROW_DROP_DOWN_ICON_PATH,
  ARTICLE_ICON_PATH,
  BUILD_ICON_PATH,
  CALENDAR_MONTH_ICON_PATH,
  CHECKLIST_ICON_PATH,
  DATE_RANGE_ICON_PATH,
  EVENT_ICON_PATH,
  FLAG_ICON_PATH,
  HELP_OUTLINE_ICON_PATH,
  LIBRARY_ADD_ICON_PATH,
  PHOTO_ICON_PATH,
  RADIO_BUTTON_ICON_PATH,
  SCHOOL_ICON_PATH,
  SHORT_TEXT_ICON_PATH,
  STAR_ICON_PATH,
  SUBJECT_ICON_PATH,
  WORK_ICON_PATH,
  WORKSPACE_PREMIUM_ICON_PATH,
} from "../constants/icons.ts";
import { QUESTION_TYPE } from "../constants/questions.ts";
import { orElse } from "../guards.ts";
import { isQuestionType } from "../question-type.ts";
import type { Question } from "../types/questions.ts";
import type { QuestionType } from "../types/question-types.ts";

const QUESTION_TYPE_ICON: Record<QuestionType, string> = {
  [QUESTION_TYPE.text]: SHORT_TEXT_ICON_PATH,
  [QUESTION_TYPE.textarea]: ARTICLE_ICON_PATH,
  [QUESTION_TYPE.radio]: RADIO_BUTTON_ICON_PATH,
  [QUESTION_TYPE.select]: ARROW_DROP_DOWN_ICON_PATH,
  [QUESTION_TYPE.year]: CALENDAR_MONTH_ICON_PATH,
  [QUESTION_TYPE.date]: EVENT_ICON_PATH,
  [QUESTION_TYPE.picklist]: CHECKLIST_ICON_PATH,
  [QUESTION_TYPE.period]: DATE_RANGE_ICON_PATH,
  [QUESTION_TYPE.photo]: PHOTO_ICON_PATH,
  [QUESTION_TYPE.rating]: STAR_ICON_PATH,
  [QUESTION_TYPE.group]: LIBRARY_ADD_ICON_PATH,
};

const STEP_ICON: Readonly<Partial<Record<string, string>>> = {
  contact: ACCOUNT_CIRCLE_ICON_PATH,
  profiel: SUBJECT_ICON_PATH,
  werk: WORK_ICON_PATH,
  opleiding: SCHOOL_ICON_PATH,
  vaardigheden: BUILD_ICON_PATH,
  certificaten: WORKSPACE_PREMIUM_ICON_PATH,
  afronden: FLAG_ICON_PATH,
};

export function questionTypeIconPath(type: unknown): string {
  return isQuestionType(type)
    ? QUESTION_TYPE_ICON[type]
    : HELP_OUTLINE_ICON_PATH;
}

export function questionIconPath(
  question: Pick<Question, "type" | "icon">,
): string {
  return orElse(question.icon, questionTypeIconPath(question.type));
}

export function stepIconPath(id: string): string {
  return orElse(STEP_ICON[id], HELP_OUTLINE_ICON_PATH);
}
