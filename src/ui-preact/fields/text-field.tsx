import {
  AUTOCOMPLETE_OFF,
  DEFAULT_ANSWER_PLACEHOLDER,
} from "../../constants/fields.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { cardTitleId, fieldInputId } from "./field-identity.ts";

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function TextField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const id = fieldInputId(scope, question.qid);
  return (
    <label class="field" for={id}>
      <input
        id={id}
        type="text"
        placeholder={question.placeholder ?? DEFAULT_ANSWER_PLACEHOLDER}
        inputmode={question.inputMode ?? undefined}
        maxlength={question.maxLength ?? undefined}
        autocomplete={AUTOCOMPLETE_OFF}
        aria-labelledby={cardTitleId(scope, question.qid)}
        value={stringValue(value)}
        onInput={(event) => onAnswer(question.qid, event.currentTarget.value)}
      />
    </label>
  );
}
