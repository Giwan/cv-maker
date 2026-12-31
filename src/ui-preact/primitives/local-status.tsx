import { ARIA_ROLE, UI_CLASS } from "../../constants/ui.ts";
import type { LocalStatusProps } from "../../types/ui/primitives.ts";
import { CvText } from "../cv-text.tsx";

export function LocalStatus({ text }: LocalStatusProps) {
  return (
    <span
      class={UI_CLASS.visuallyHidden}
      role={ARIA_ROLE.status}
      aria-live="polite"
    >
      <CvText text={text} />
    </span>
  );
}
