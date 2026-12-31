import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import { whenChecked } from "../dom-events.ts";
import type { ChoiceInputProps } from "../../types/ui/fields.ts";

export function RadioInput(
  { id, name, value, checked, ariaLabel, onSelect, onClickToggle }:
    ChoiceInputProps,
) {
  return (
    <input
      type="radio"
      tabindex={WEBKIT_TABINDEX}
      id={id}
      name={name}
      value={value}
      aria-label={ariaLabel}
      checked={checked}
      onChange={whenChecked(onSelect)}
      onClick={onClickToggle}
    />
  );
}
