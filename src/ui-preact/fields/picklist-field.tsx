import { ADD_ICON_PATH } from "../../constants/icons.ts";
import { useState } from "preact/hooks";
import { ARIA_ROLE, BUTTON_TYPE } from "../../constants/ui.ts";
import {
  AUTOCOMPLETE_OFF,
  PICK_CUSTOM_ID_PREFIX,
  PICK_ID_PREFIX,
} from "../../constants/fields.ts";
import { hasContent, isString, orEmpty } from "../../guards.ts";
import { allowsCustomAnswers } from "../../question-defaults.ts";
import { useStrings } from "../locale-context.ts";
import { controlValue, preventDefaultThen } from "../dom-events.ts";
import type {
  AnswerFieldProps,
  PicklistChoiceProps,
  PicklistChoicesProps,
  PicklistCustomFormProps,
} from "../../types/ui/fields.ts";
import type { ResolvedOption } from "../../types/locale.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";
import { CvText } from "../cv-text.tsx";
import { CheckboxInput } from "../primitives/checkbox-input.tsx";
import { Choices } from "../primitives/choices.tsx";
import { TextButton } from "../primitives/text-button.tsx";
import {
  cardTitleId,
  helpDescribedBy,
  prefixedFieldId,
} from "./field-identity.ts";
import { usePendingFocus } from "../use-pending-focus.ts";

function selectedValues(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isString) : [];
}

function mergedOptions(
  question: ResolvedQuestion,
  selected: string[],
): ResolvedOption[] {
  const options = [...orEmpty(question.options)];
  const known = new Set(options.map((option) => option.value));
  for (const item of selected) {
    if (!known.has(item)) options.push({ value: item, label: item });
  }
  return options;
}

function optionId(scope: string, qid: string, option: string): string {
  return prefixedFieldId(PICK_ID_PREFIX, scope, `${qid}-${option}`);
}

function reportable(selected: string[]): string[] | null {
  return hasContent(selected) ? [...selected] : null;
}

function toggled(
  selected: string[],
  option: string,
  checked: boolean,
): string[] {
  if (checked) {
    return selected.includes(option) ? selected : [...selected, option];
  }
  return selected.filter((item) => item !== option);
}

function optionToggle(
  option: string,
  onSelect: PicklistChoicesProps["onSelect"],
) {
  return (checked: boolean) => onSelect(option, checked);
}

function PicklistChoice(
  { option, id, checked, onToggle }: PicklistChoiceProps,
) {
  return (
    <label class="choice" for={id}>
      <CheckboxInput
        id={id}
        value={option.value}
        checked={checked}
        onToggle={onToggle}
      />
      <span>
        <CvText text={option.label} />
      </span>
    </label>
  );
}

function PicklistChoices(
  { question, scope, selected, onSelect }: PicklistChoicesProps,
) {
  return (
    <Choices>
      {mergedOptions(question, selected).map((option) => (
        <PicklistChoice
          key={option.value}
          option={option}
          id={optionId(scope, question.qid, option.value)}
          checked={selected.includes(option.value)}
          onToggle={optionToggle(option.value, onSelect)}
        />
      ))}
    </Choices>
  );
}

function PicklistCustomForm(
  { question, scope, onAdd }: PicklistCustomFormProps,
) {
  const strings = useStrings();
  const [customText, setCustomText] = useState("");

  if (!allowsCustomAnswers(question)) return null;

  const customId = prefixedFieldId(PICK_CUSTOM_ID_PREFIX, scope, question.qid);

  const submit = () => {
    const name = customText.trim();
    if (!hasContent(name)) return;

    setCustomText("");
    onAdd(name);
  };

  return (
    <form
      class="picklist-custom"
      onSubmit={preventDefaultThen(submit)}
    >
      <label class="field" for={customId}>
        <input
          id={customId}
          type="text"
          placeholder={strings.fields.picklistCustomPlaceholder}
          autocomplete={AUTOCOMPLETE_OFF}
          aria-label={strings.fields.picklistCustomAriaLabel}
          value={customText}
          onInput={controlValue(setCustomText)}
        />
      </label>
      <TextButton
        type={BUTTON_TYPE.submit}
        iconPath={ADD_ICON_PATH}
        label={strings.fields.picklistAddLabel}
      />
    </form>
  );
}

export function PicklistField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const selected = selectedValues(value);
  const requestFocus = usePendingFocus();

  const select = (option: string, checked: boolean) =>
    onAnswer(question.qid, reportable(toggled(selected, option, checked)));

  const addCustom = (name: string) => {
    select(name, true);
    requestFocus(optionId(scope, question.qid, name));
  };

  return (
    <div
      class="picklist"
      role={ARIA_ROLE.group}
      aria-labelledby={cardTitleId(scope, question.qid)}
      aria-describedby={helpDescribedBy(question, scope)}
    >
      <PicklistChoices
        question={question}
        scope={scope}
        selected={selected}
        onSelect={select}
      />
      <PicklistCustomForm
        question={question}
        scope={scope}
        onAdd={addCustom}
      />
    </div>
  );
}
