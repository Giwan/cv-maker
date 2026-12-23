import { useId } from "preact/hooks";
import { TEMPLATE_IDS } from "../constants/templates.ts";
import { ARIA_ROLE } from "../constants/ui.ts";
import type { TemplateId } from "../types/template.ts";
import type {
  TemplateChoiceProps,
  TemplateChoicesProps,
} from "../types/ui/template.ts";
import { withValue } from "./dom-events.ts";
import { useStrings } from "./locale-context.ts";
import { RadioInput } from "./primitives/radio-input.tsx";

function isActiveTemplate(option: TemplateId, current: TemplateId): boolean {
  return option === current;
}

function TemplateChoice(
  { option, current, groupName, onChoose }: TemplateChoiceProps,
) {
  const strings = useStrings();
  return (
    <label class="template-choice">
      <RadioInput
        name={groupName}
        value={option}
        checked={isActiveTemplate(option, current)}
        onSelect={withValue(option, onChoose)}
      />
      <span class="template-choice__name">
        {strings.template.names[option]}
      </span>
    </label>
  );
}

export function TemplateChoices({ template }: TemplateChoicesProps) {
  const strings = useStrings();
  const groupName = useId();
  return (
    <div
      class="template-choices"
      role={ARIA_ROLE.radiogroup}
      aria-label={strings.template.groupLabel}
    >
      {TEMPLATE_IDS.map((option) => (
        <TemplateChoice
          key={option}
          option={option}
          current={template.current}
          groupName={groupName}
          onChoose={template.onChoose}
        />
      ))}
    </div>
  );
}
