import { DEFAULT_TEXTAREA_ROWS } from "../../constants/fields.ts";
import { useStrings } from "../locale-context.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { cardTitleId, fieldInputId } from "./field-identity.ts";
import { stringValue } from "./string-value.ts";

export function TextareaField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
  const id = fieldInputId(scope, question.qid);
  return (
    <label class="field" for={id}>
      <textarea
        id={id}
        rows={question.rows ?? DEFAULT_TEXTAREA_ROWS}
        placeholder={question.placeholder ?? strings.fields.answerPlaceholder}
        maxlength={question.maxLength ?? undefined}
        aria-labelledby={cardTitleId(scope, question.qid)}
        value={stringValue(value)}
        onInput={(event) => onAnswer(question.qid, event.currentTarget.value)}
      />
    </label>
  );
}
