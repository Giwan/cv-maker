import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { cardTitleId, fieldInputId } from "./field-identity.ts";

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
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
        onChange={(event) => onAnswer(question.qid, event.currentTarget.value)}
      >
        {question.placeholder
          ? <option value="">{question.placeholder}</option>
          : null}
        {(question.options ?? []).map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
