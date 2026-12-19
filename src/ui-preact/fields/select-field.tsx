import { orEmpty } from "../../guards.ts";
import type {
  AnswerFieldProps,
  PlaceholderOptionProps,
} from "../../types/ui/fields.ts";
import { answerInput } from "./answer-input.ts";
import { cardTitleId, fieldInputId } from "./field-identity.ts";
import { OptionItem } from "../primitives/option-item.tsx";
import { stringValue } from "./string-value.ts";

function PlaceholderOption({ placeholder }: PlaceholderOptionProps) {
  if (!placeholder) return null;
  return <option value="">{placeholder}</option>;
}

export function SelectField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const id = fieldInputId(scope, question.qid);
  return (
    <label class="field" for={id}>
      <select
        id={id}
        aria-labelledby={cardTitleId(scope, question.qid)}
        value={stringValue(value)}
        onChange={answerInput(question.qid, onAnswer)}
      >
        <PlaceholderOption placeholder={question.placeholder} />
        {orEmpty(question.options).map((option) => (
          <OptionItem key={option.value} option={option} />
        ))}
      </select>
    </label>
  );
}
