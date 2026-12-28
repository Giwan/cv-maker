import { AUTOCOMPLETE_OFF } from "../../constants/fields.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { isPresent } from "../../guards.ts";
import { answerInput } from "./answer-input.ts";
import {
  cardTitleId,
  fieldInputId,
  helpDescribedBy,
} from "./field-identity.ts";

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
        aria-describedby={helpDescribedBy(question, scope)}
        value={dateValue(value)}
        onInput={answerInput(question.qid, onAnswer)}
      />
    </label>
  );
}
