import { RADIO_ID_PREFIX } from "../../constants/fields.ts";
import { ARIA_ROLE } from "../../constants/ui.ts";
import { orEmpty } from "../../guards.ts";
import { withValue } from "../dom-events.ts";
import type {
  AnswerFieldProps,
  RadioOptionProps,
} from "../../types/ui/fields.ts";
import { CvText } from "../cv-text.tsx";
import { Choices } from "../primitives/choices.tsx";
import { RadioInput } from "../primitives/radio-input.tsx";
import {
  cardTitleId,
  helpDescribedBy,
  prefixedFieldId,
  slug,
} from "./field-identity.ts";
import { isCurrentOption } from "./option-match.ts";
import { stringValue } from "./string-value.ts";

function RadioOption(
  { option, name, current, onChoose, onToggle }: RadioOptionProps,
) {
  const id = `${name}-${slug(option.value)}`;
  return (
    <label class="choice" for={id}>
      <RadioInput
        id={id}
        name={name}
        value={option.value}
        checked={isCurrentOption(current, option)}
        onSelect={withValue(option.value, onChoose)}
        onClickToggle={withValue(option.value, onToggle)}
      />
      <span>
        <CvText text={option.label} />
      </span>
    </label>
  );
}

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
      describedBy={helpDescribedBy(question, scope)}
    >
      {orEmpty(question.options).map((option) => (
        <RadioOption
          key={option.value}
          option={option}
          name={name}
          current={current}
          onChoose={choose}
          onToggle={toggle}
        />
      ))}
    </Choices>
  );
}
