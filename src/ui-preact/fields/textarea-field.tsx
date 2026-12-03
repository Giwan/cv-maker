import {
  DEFAULT_ANSWER_PLACEHOLDER,
  DEFAULT_TEXTAREA_ROWS,
} from "../../constants/fields.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { cardTitleId, fieldInputId } from "./field-identity.ts";

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function TextareaField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const id = fieldInputId(scope, question.qid);
  return (
    <label class="field" for={id}>
      <textarea
        id={id}
        rows={question.rows ?? DEFAULT_TEXTAREA_ROWS}
        placeholder={question.placeholder ?? DEFAULT_ANSWER_PLACEHOLDER}
        maxlength={question.maxLength ?? undefined}
        aria-labelledby={cardTitleId(scope, question.qid)}
        value={stringValue(value)}
        onInput={(event) => onAnswer(question.qid, event.currentTarget.value)}
      />
    </label>
  );
}
