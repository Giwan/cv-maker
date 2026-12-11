import { AUTOCOMPLETE_OFF } from "../../constants/fields.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { isPresent } from "../../guards.ts";
import { cardTitleId, fieldInputId } from "./field-identity.ts";

function dateValue(value: unknown): string {
  return isPresent(value) ? String(value) : "";
}

export function DateField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const id = fieldInputId(scope, question.qid);
  return (
    <label class="field" for={id}>
      <input
        id={id}
        type="date"
        autocomplete={AUTOCOMPLETE_OFF}
        aria-labelledby={cardTitleId(scope, question.qid)}
        value={dateValue(value)}
        onInput={(event) => onAnswer(question.qid, event.currentTarget.value)}
      />
    </label>
  );
}
