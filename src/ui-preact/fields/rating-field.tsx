import { ARIA_ROLE } from "../../constants/ui.ts";
import { RATING_ID_PREFIX } from "../../constants/fields.ts";
import { hasContent, orEmpty } from "../../guards.ts";
import { useStrings } from "../locale-context.ts";
import { usePendingFocus } from "../use-pending-focus.ts";
import { withValue } from "../dom-events.ts";
import type {
  AnswerFieldProps,
  RatingClearButtonProps,
  RatingOptionProps,
} from "../../types/ui/fields.ts";
import { RadioInput } from "../primitives/radio-input.tsx";
import { TextButton } from "../primitives/text-button.tsx";
import {
  cardTitleId,
  helpDescribedBy,
  prefixedFieldId,
} from "./field-identity.ts";
import { isCurrentOption } from "./option-match.ts";
import { stringValue } from "./string-value.ts";

function RatingClearButton({ visible, onClear }: RatingClearButtonProps) {
  const strings = useStrings();
  if (!visible) return null;
  return (
    <TextButton
      label={strings.fields.ratingClearLabel}
      onClick={onClear}
    />
  );
}

function RatingOption(
  { option, name, index, current, onChoose }: RatingOptionProps,
) {
  const id = `${name}-${index}`;
  return (
    <label class="rating-option" for={id}>
      <RadioInput
        id={id}
        name={name}
        value={option.value}
        checked={isCurrentOption(current, option)}
        onSelect={withValue(option.value, onChoose)}
      />
      <span>{option.label}</span>
    </label>
  );
}

export function RatingField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const name = prefixedFieldId(RATING_ID_PREFIX, scope, question.qid);
  const current = stringValue(value);
  const requestFocus = usePendingFocus();

  const choose = (optionValue: string) => onAnswer(question.qid, optionValue);

  const clear = () => {
    onAnswer(question.qid, null);
    requestFocus(`${name}-0`);
  };

  return (
    <>
      <div
        class="rating"
        role={ARIA_ROLE.radiogroup}
        aria-labelledby={cardTitleId(scope, question.qid)}
        aria-describedby={helpDescribedBy(question, scope)}
      >
        {orEmpty(question.options).map((option, index) => (
          <RatingOption
            key={index}
            option={option}
            name={name}
            index={index}
            current={current}
            onChoose={choose}
          />
        ))}
      </div>
      <RatingClearButton visible={hasContent(current)} onClear={clear} />
    </>
  );
}
