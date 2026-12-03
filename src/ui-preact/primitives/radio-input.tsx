import { WEBKIT_TABINDEX } from "../../constants/fields.ts";
import type { ChoiceInputProps } from "../../types/ui/fields.ts";

export function RadioInput(
  { id, name, value, checked, onSelect, onClickToggle }: ChoiceInputProps,
) {
  return (
    <input
      type="radio"
      tabindex={WEBKIT_TABINDEX}
      id={id}
      name={name}
      value={value}
      checked={checked}
      onChange={(event) => {
        if (event.currentTarget.checked) onSelect?.();
      }}
      onClick={() => onClickToggle?.()}
    />
  );
}
