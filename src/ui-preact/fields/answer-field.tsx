import { isPresent } from "../../guards.ts";
import {
  isDate,
  isGroup,
  isPeriod,
  isPhoto,
  isPicklist,
  isRadio,
  isRating,
  isSelect,
  isText,
  isTextarea,
  isYear,
} from "../../question-type.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { useStrings } from "../locale-context.ts";
import { DateField } from "./date-field.tsx";
import { GroupField } from "./group-field.tsx";
import { PeriodField } from "./period-field.tsx";
import { PhotoField } from "./photo-field.tsx";
import { PicklistField } from "./picklist-field.tsx";
import { RadioField } from "./radio-field.tsx";
import { RatingField } from "./rating-field.tsx";
import { SelectField } from "./select-field.tsx";
import { TextareaField } from "./textarea-field.tsx";
import { TextField } from "./text-field.tsx";
import { YearField } from "./year-field.tsx";
import { CardHelp } from "../primitives/card-help.tsx";
import { NameField } from "./name-field.tsx";
import { isNameQid } from "../wizard-state.ts";

const ANSWER_FIELD_CHECKS = [
  isText,
  isTextarea,
  isYear,
  isRadio,
  isSelect,
  isRating,
  isPicklist,
  isDate,
  isPeriod,
  isGroup,
  isPhoto,
];

export function isAnswerFieldType(type: unknown): boolean {
  return ANSWER_FIELD_CHECKS.some((check) => check(type));
}

export function AnswerField(props: AnswerFieldProps) {
  const strings = useStrings();
  if (isNameQid(props.question.qid)) return <NameField {...props} />;
  if (isTextarea(props.question.type)) return <TextareaField {...props} />;
  if (isYear(props.question.type)) return <YearField {...props} />;
  if (isRadio(props.question.type)) return <RadioField {...props} />;
  if (isSelect(props.question.type)) return <SelectField {...props} />;
  if (isRating(props.question.type)) return <RatingField {...props} />;
  if (isPicklist(props.question.type)) return <PicklistField {...props} />;
  if (isDate(props.question.type)) return <DateField {...props} />;
  if (isPeriod(props.question.type)) return <PeriodField {...props} />;
  if (isGroup(props.question.type)) return <GroupField {...props} />;
  if (isPhoto(props.question.type)) {
    if (isPresent(props.photo)) {
      return <PhotoField {...props} photo={props.photo} />;
    }
    return <CardHelp>{strings.photo.unavailableNotice}</CardHelp>;
  }
  return <TextField {...props} />;
}
