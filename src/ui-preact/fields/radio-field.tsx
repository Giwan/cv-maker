import { RADIO_ID_PREFIX } from "../../constants/fields.ts";
import { ARIA_ROLE } from "../../constants/ui.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { CvText } from "../cv-text.tsx";
import { Choices } from "../primitives/choices.tsx";
import { RadioInput } from "../primitives/radio-input.tsx";
import { cardTitleId, prefixedFieldId, slug } from "./field-identity.ts";

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function RadioField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const name = prefixedFieldId(RADIO_ID_PREFIX, scope, question.qid);
  const current = stringValue(value);

  const choose = (option: string) => onAnswer(question.qid, option);
  const toggle = (option: string) => {
    if (option === current) onAnswer(question.qid, null);
  };

  return (
    <Choices
      role={ARIA_ROLE.radiogroup}
      labelledBy={cardTitleId(scope, question.qid)}
    >
      {(question.options ?? []).map((option) => {
        const id = `${name}-${slug(option)}`;
        return (
          <label key={id} class="choice" for={id}>
            <RadioInput
              id={id}
              name={name}
              value={option}
              checked={current === option}
              onSelect={() => choose(option)}
              onClickToggle={() => toggle(option)}
            />
            <span>
              <CvText text={option} />
            </span>
          </label>
        );
      })}
    </Choices>
  );
}
