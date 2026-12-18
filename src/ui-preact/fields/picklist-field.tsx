import { ADD_ICON_PATH } from "../../constants/icons.ts";
import { useEffect, useState } from "preact/hooks";
import { ARIA_ROLE } from "../../constants/ui.ts";
import {
  AUTOCOMPLETE_OFF,
  PICK_CUSTOM_ID_PREFIX,
  PICK_ID_PREFIX,
} from "../../constants/fields.ts";
import { BUTTON_TYPE } from "../../constants/ui.ts";
import { hasContent } from "../../guards.ts";
import { allowsCustomAnswers } from "../../question-defaults.ts";
import { useStrings } from "../locale-context.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import type { ResolvedOption } from "../../types/locale.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";
import { CvText } from "../cv-text.tsx";
import { CheckboxInput } from "../primitives/checkbox-input.tsx";
import { Choices } from "../primitives/choices.tsx";
import { TextButton } from "../primitives/text-button.tsx";
import { cardTitleId, prefixedFieldId } from "./field-identity.ts";

function selectedValues(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isText) : [];
}

function isText(entry: unknown): entry is string {
  return typeof entry === "string";
}

function mergedOptions(
  question: ResolvedQuestion,
  selected: string[],
): ResolvedOption[] {
  const options = [...(question.options ?? [])];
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

export function PicklistField(
  { question, value, onAnswer, scope = "" }: AnswerFieldProps,
) {
  const strings = useStrings();
  const selected = selectedValues(value);
  const [customText, setCustomText] = useState("");
  const [pendingFocus, setPendingFocus] = useState("");

  useEffect(() => {
    if (!hasContent(pendingFocus)) return;
    document.getElementById(pendingFocus)?.focus();
    setPendingFocus("");
  }, [pendingFocus]);

  const choose = (optionValue: string, checked: boolean) =>
    onAnswer(question.qid, reportable(toggled(selected, optionValue, checked)));

  const submitCustom = () => {
    const name = customText.trim();
    if (!hasContent(name)) return;
    const next = selected.includes(name) ? selected : [...selected, name];
    setCustomText("");
    onAnswer(question.qid, reportable(next));
    setPendingFocus(optionId(scope, question.qid, name));
  };

  const customId = prefixedFieldId(PICK_CUSTOM_ID_PREFIX, scope, question.qid);

  return (
    <div
      class="picklist"
      role={ARIA_ROLE.group}
      aria-labelledby={cardTitleId(scope, question.qid)}
    >
      <Choices>
        {mergedOptions(question, selected).map((option) => {
          const id = optionId(scope, question.qid, option.value);
          return (
            <label key={id} class="choice" for={id}>
              <CheckboxInput
                id={id}
                value={option.value}
                checked={selected.includes(option.value)}
                onToggle={(checked) => choose(option.value, checked)}
              />
              <span>
                <CvText text={option.label} />
              </span>
            </label>
          );
        })}
      </Choices>
      {allowsCustomAnswers(question)
        ? (
          <form
            class="picklist-custom"
            onSubmit={(event) => {
              event.preventDefault();
              submitCustom();
            }}
          >
            <label class="field" for={customId}>
              <input
                id={customId}
                type="text"
                placeholder={strings.fields.picklistCustomPlaceholder}
                autocomplete={AUTOCOMPLETE_OFF}
                aria-label={strings.fields.picklistCustomAriaLabel}
                value={customText}
                onInput={(event) => setCustomText(event.currentTarget.value)}
              />
            </label>
            <TextButton
              type={BUTTON_TYPE.submit}
              iconPath={ADD_ICON_PATH}
              label={strings.fields.picklistAddLabel}
            />
          </form>
        )
        : null}
    </div>
  );
}
