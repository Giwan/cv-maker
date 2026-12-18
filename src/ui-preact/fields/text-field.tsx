import { AUTOCOMPLETE_OFF } from "../../constants/fields.ts";
import { useStrings } from "../locale-context.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { cardTitleId, fieldInputId } from "./field-identity.ts";
import { stringValue } from "./string-value.ts";

export function TextField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
  const id = fieldInputId(scope, question.qid);
  return (
    <label class="field" for={id}>
      <input
        id={id}
        type="text"
        placeholder={question.placeholder ?? strings.fields.answerPlaceholder}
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
