import { orElse } from "../../guards.ts";
import { AUTOCOMPLETE_OFF } from "../../constants/fields.ts";
import { useStrings } from "../locale-context.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { answerInput } from "./answer-input.ts";
import {
  cardTitleId,
  fieldInputId,
  helpDescribedBy,
} from "./field-identity.ts";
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
        placeholder={orElse(
          question.placeholder,
          strings.fields.answerPlaceholder,
        )}
        inputmode={question.inputMode}
        maxlength={question.maxLength}
        autocomplete={AUTOCOMPLETE_OFF}
        aria-labelledby={cardTitleId(scope, question.qid)}
        aria-describedby={helpDescribedBy(question, scope)}
        value={stringValue(value)}
        onInput={answerInput(question.qid, onAnswer)}
      />
    </label>
  );
}
