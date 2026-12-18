import { useEffect, useState } from "preact/hooks";
import { ARIA_ROLE } from "../../constants/ui.ts";
import { RATING_ID_PREFIX } from "../../constants/fields.ts";
import { hasContent } from "../../guards.ts";
import { useStrings } from "../locale-context.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import { RadioInput } from "../primitives/radio-input.tsx";
import { TextButton } from "../primitives/text-button.tsx";
import { cardTitleId, prefixedFieldId } from "./field-identity.ts";
import { stringValue } from "./string-value.ts";

export function RatingField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
  const name = prefixedFieldId(RATING_ID_PREFIX, scope, question.qid);
  const current = stringValue(value);
  const [pendingFocus, setPendingFocus] = useState("");

  useEffect(() => {
    if (!hasContent(pendingFocus)) return;
    document.getElementById(pendingFocus)?.focus();
    setPendingFocus("");
  }, [pendingFocus]);

  const choose = (optionValue: string) => onAnswer(question.qid, optionValue);

  const clear = () => {
    onAnswer(question.qid, null);
    setPendingFocus(`${name}-0`);
  };

  return (
    <>
      <div
        class="rating"
        role={ARIA_ROLE.radiogroup}
        aria-labelledby={cardTitleId(scope, question.qid)}
      >
        {(question.options ?? []).map((option, index) => {
          const id = `${name}-${index}`;
          return (
            <label key={id} class="rating-option" for={id}>
              <RadioInput
                id={id}
                name={name}
                value={option.value}
                checked={current === option.value}
                onSelect={() => choose(option.value)}
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
      {hasContent(current)
        ? <TextButton label={strings.fields.ratingClearLabel} onClick={clear} />
        : null}
    </>
  );
}
