import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import { orFalse } from "../../guards.ts";
import { controlChecked } from "../dom-events.ts";
import type { ChoiceInputProps } from "../../types/ui/fields.ts";

export function CheckboxInput(
  { id, value, checked, disabled, ariaLabelledby, onToggle }: ChoiceInputProps,
) {
  return (
    <input
      type="checkbox"
      tabindex={WEBKIT_TABINDEX}
      id={id}
      value={value}
      checked={checked}
      disabled={orFalse(disabled)}
      aria-labelledby={ariaLabelledby}
      onChange={controlChecked(onToggle)}
    />
  );
}
