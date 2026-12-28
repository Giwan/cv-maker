import {
  DIRECTIONS_CAR_ICON_PATH,
  EMAIL_ICON_PATH,
  LOCATION_ON_ICON_PATH,
  PHONE_ICON_PATH,
  WORK_ICON_PATH,
} from "../../constants/icons.ts";
import {
  AUTOCOMPLETE_ADDRESS_LEVEL2,
  AUTOCOMPLETE_EMAIL,
  AUTOCOMPLETE_ORGANIZATION_TITLE,
  AUTOCOMPLETE_TEL,
  LICENCE_DETAILS_QID,
  LICENCE_QID,
} from "../../constants/fields.ts";
import { QID } from "../../constants/qids.ts";
import { orElse } from "../../guards.ts";
import { isPhoto } from "../../question-type.ts";
import type { ResolvedQuestion, ResolvedStep } from "../../types/questions.ts";
import { questionTypeIconPath } from "../question-icons.ts";
import { isNameQid } from "../wizard-state.ts";
import { isConditionallyHidden } from "./conditional-visibility.ts";

const CONTACT_FULL_WIDTH_QIDS: readonly string[] = [
  QID.photo,
  QID.name,
  QID.label,
];

const CONTACT_AUTOCOMPLETE: Readonly<Record<string, string>> = {
  [QID.label]: AUTOCOMPLETE_ORGANIZATION_TITLE,
  [QID.phone]: AUTOCOMPLETE_TEL,
  [QID.email]: AUTOCOMPLETE_EMAIL,
  [QID.city]: AUTOCOMPLETE_ADDRESS_LEVEL2,
};

const CONTACT_FIELD_ICONS: Readonly<Record<string, string>> = {
  [QID.label]: WORK_ICON_PATH,
  [QID.phone]: PHONE_ICON_PATH,
  [QID.email]: EMAIL_ICON_PATH,
  [QID.city]: LOCATION_ON_ICON_PATH,
  [LICENCE_DETAILS_QID]: DIRECTIONS_CAR_ICON_PATH,
};

export function isContactStep(step: ResolvedStep): boolean {
  return step.questions.some((question) => isNameQid(question.qid));
}

export function isContactFullWidthQid(qid: string): boolean {
  return CONTACT_FULL_WIDTH_QIDS.includes(qid);
}

export function isLicenceQid(qid: string): boolean {
  return qid === LICENCE_QID;
}

export function contactQuestionOrder(
  questions: ResolvedQuestion[],
): ResolvedQuestion[] {
  const photos = questions.filter((question) => isPhoto(question.type));
  const others = questions.filter((question) => !isPhoto(question.type));
  return [...photos, ...others];
}

export function isQuestionHidden(
  qid: string,
  answers: Record<string, unknown>,
  contact: boolean,
): boolean {
  if (contact) return isLicenceQid(qid);
  return isConditionallyHidden(qid, answers);
}

export function contactAutocomplete(
  question: ResolvedQuestion,
): string | undefined {
  return CONTACT_AUTOCOMPLETE[question.qid];
}

export function contactFieldIconPath(question: ResolvedQuestion): string {
  return orElse(
    CONTACT_FIELD_ICONS[question.qid],
    questionTypeIconPath(question.type),
  );
}
