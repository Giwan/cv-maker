import { UI_CLASS } from "../../constants/ui.ts";
import { controlTarget } from "../dom-events.ts";
import type { HiddenFileInputProps } from "../../types/ui/primitives.ts";

export function HiddenFileInput(
  { id, inputRef, accept, ariaDescribedBy, onChange }: HiddenFileInputProps,
) {
  return (
    <input
      id={id}
      ref={inputRef}
      type="file"
      accept={accept}
      class={UI_CLASS.visuallyHidden}
      tabindex={-1}
      aria-hidden="true"
      aria-describedby={ariaDescribedBy}
      onChange={controlTarget(onChange)}
    />
  );
}
