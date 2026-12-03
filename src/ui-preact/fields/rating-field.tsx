import { RATING_ID_PREFIX } from "../../constants/fields.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { RadioInput } from "../primitives/radio-input.tsx";
import { cardTitleId, prefixedFieldId } from "./field-identity.ts";

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function RatingField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const name = prefixedFieldId(RATING_ID_PREFIX, scope, question.qid);
  const current = stringValue(value);

  const choose = (option: string) => onAnswer(question.qid, option);
  const toggle = (option: string) => {
    if (option === current) onAnswer(question.qid, null);
  };

  return (
    <div
      class="rating"
      role="radiogroup"
      aria-labelledby={cardTitleId(scope, question.qid)}
    >
      {(question.options ?? []).map((option, index) => {
        const id = `${name}-${index}`;
        return (
          <label key={id} class="rating-option" for={id}>
            <RadioInput
              id={id}
              name={name}
              value={option}
              checked={current === option}
              onSelect={() => choose(option)}
              onClickToggle={() => toggle(option)}
            />
            <span>{option}</span>
          </label>
        );
      })}
    </div>
  );
}
