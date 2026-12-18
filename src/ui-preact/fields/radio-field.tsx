import { RADIO_ID_PREFIX } from "../../constants/fields.ts";
import { ARIA_ROLE } from "../../constants/ui.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { CvText } from "../cv-text.tsx";
import { Choices } from "../primitives/choices.tsx";
import { RadioInput } from "../primitives/radio-input.tsx";
import { cardTitleId, prefixedFieldId, slug } from "./field-identity.ts";
import { stringValue } from "./string-value.ts";

export function RadioField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const name = prefixedFieldId(RADIO_ID_PREFIX, scope, question.qid);
  const current = stringValue(value);

  const choose = (optionValue: string) => onAnswer(question.qid, optionValue);
  const toggle = (optionValue: string) => {
    if (optionValue === current) onAnswer(question.qid, null);
  };

  return (
    <Choices
      role={ARIA_ROLE.radiogroup}
      labelledBy={cardTitleId(scope, question.qid)}
    >
      {(question.options ?? []).map((option) => {
        const id = `${name}-${slug(option.value)}`;
        return (
          <label key={id} class="choice" for={id}>
            <RadioInput
              id={id}
              name={name}
              value={option.value}
              checked={current === option.value}
              onSelect={() => choose(option.value)}
              onClickToggle={() => toggle(option.value)}
            />
            <span>
              <CvText text={option.label} />
            </span>
          </label>
        );
      })}
    </Choices>
  );
}
