import { orElse } from "../../guards.ts";
import { DEFAULT_TEXTAREA_ROWS } from "../../constants/fields.ts";
import { UI_CLASS } from "../../constants/ui.ts";
import { useStrings } from "../locale-context.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { answerInput } from "./answer-input.ts";
import {
  cardTitleId,
  fieldInputId,
  helpDescribedBy,
} from "./field-identity.ts";
import { stringValue } from "./string-value.ts";
import { QuickAdd } from "./quick-add.tsx";

export function TextareaField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
  const id = fieldInputId(scope, question.qid);
  const text = stringValue(value);
  return (
    <div class={UI_CLASS.textareaField}>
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
          aria-describedby={helpDescribedBy(question, scope)}
          value={text}
          onInput={answerInput(question.qid, onAnswer)}
        />
      </label>
      <QuickAdd
        qid={question.qid}
        value={text}
        maxLength={question.maxLength}
        onAnswer={onAnswer}
      />
    </div>
  );
}
