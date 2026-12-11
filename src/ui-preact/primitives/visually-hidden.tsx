import { UI_CLASS } from "../../constants/ui.ts";
import type { VisuallyHiddenProps } from "../../types/ui/primitives.ts";

export function VisuallyHidden({ children, id }: VisuallyHiddenProps) {
  return <span id={id} class={UI_CLASS.visuallyHidden}>{children}</span>;
}
