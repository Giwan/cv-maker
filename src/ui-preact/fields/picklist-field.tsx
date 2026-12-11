import { ADD_ICON_PATH } from "../../constants/icons.ts";
import { useEffect, useState } from "preact/hooks";
import { ARIA_ROLE } from "../../constants/ui.ts";
import {
  AUTOCOMPLETE_OFF,
  PICK_CUSTOM_ID_PREFIX,
  PICK_ID_PREFIX,
  PICKLIST_ADD_LABEL,
  PICKLIST_CUSTOM_ARIA_LABEL,
  PICKLIST_CUSTOM_PLACEHOLDER,
} from "../../constants/fields.ts";
import { BUTTON_TYPE } from "../../constants/ui.ts";
import { hasContent } from "../../guards.ts";
import { allowsCustomAnswers } from "../../question-defaults.ts";
import type { AnswerFieldProps } from "../../types/ui/fields.ts";
import type { Question } from "../../types/questions.ts";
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

function mergedOptions(question: Question, selected: string[]): string[] {
  const options = [...(question.options ?? [])];
  for (const item of selected) {
    if (!options.includes(item)) options.push(item);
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
  const selected = selectedValues(value);
  const [customText, setCustomText] = useState("");
  const [pendingFocus, setPendingFocus] = useState("");

  useEffect(() => {
    if (!hasContent(pendingFocus)) return;
    document.getElementById(pendingFocus)?.focus();
    setPendingFocus("");
  }, [pendingFocus]);

  const choose = (option: string, checked: boolean) =>
    onAnswer(question.qid, reportable(toggled(selected, option, checked)));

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
          const id = optionId(scope, question.qid, option);
          return (
            <label key={id} class="choice" for={id}>
              <CheckboxInput
                id={id}
                value={option}
                checked={selected.includes(option)}
                onToggle={(checked) => choose(option, checked)}
              />
              <span>
                <CvText text={option} />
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
                placeholder={PICKLIST_CUSTOM_PLACEHOLDER}
                autocomplete={AUTOCOMPLETE_OFF}
                aria-label={PICKLIST_CUSTOM_ARIA_LABEL}
                value={customText}
                onInput={(event) => setCustomText(event.currentTarget.value)}
              />
            </label>
            <TextButton
              type={BUTTON_TYPE.submit}
              iconPath={ADD_ICON_PATH}
              label={PICKLIST_ADD_LABEL}
            />
          </form>
        )
        : null}
    </div>
  );
}
