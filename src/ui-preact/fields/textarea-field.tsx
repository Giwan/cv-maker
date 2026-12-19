import { orElse } from "../../guards.ts";
import { DEFAULT_TEXTAREA_ROWS } from "../../constants/fields.ts";
import { useStrings } from "../locale-context.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { answerInput } from "./answer-input.ts";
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
        rows={orElse(question.rows, DEFAULT_TEXTAREA_ROWS)}
        placeholder={orElse(
          question.placeholder,
          strings.fields.answerPlaceholder,
        )}
        maxlength={question.maxLength}
        aria-labelledby={cardTitleId(scope, question.qid)}
        value={stringValue(value)}
        onInput={answerInput(question.qid, onAnswer)}
      />
    </label>
  );
}
