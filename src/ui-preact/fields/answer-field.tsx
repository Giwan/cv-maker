import { isText, isTextarea, isYear } from "../../question-type.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { TextareaField } from "./textarea-field.tsx";
import { TextField } from "./text-field.tsx";
import { YearField } from "./year-field.tsx";

export function isAnswerFieldType(type: unknown): boolean {
  return isText(type) || isTextarea(type) || isYear(type);
}

export function AnswerField(props: AnswerFieldProps) {
  if (isTextarea(props.question.type)) return <TextareaField {...props} />;
  if (isYear(props.question.type)) return <YearField {...props} />;
  return <TextField {...props} />;
}
