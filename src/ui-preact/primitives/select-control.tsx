import { UI_CLASS } from "../../constants/ui.ts";
import type { SelectControlProps } from "../../types/ui/primitives.ts";

export function SelectControl(
  {
    children,
    id,
    value,
    disabled,
    autocomplete,
    tabindex,
    ariaLabel,
    ariaLabelledby,
    ariaDescribedby,
    onChange,
  }: SelectControlProps,
) {
  return (
    <span class={UI_CLASS.selectControl}>
      <select
        id={id}
        value={value}
        disabled={disabled}
        autocomplete={autocomplete}
        tabindex={tabindex}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        onChange={onChange}
      >
        {children}
      </select>
    </span>
  );
}
