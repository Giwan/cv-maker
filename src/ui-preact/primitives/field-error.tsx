import { ARIA_ROLE } from "../../constants/ui.ts";
import type { FieldErrorProps } from "../../types/ui/primitives.ts";

export function FieldError(
  { children, id, role = ARIA_ROLE.alert }: FieldErrorProps,
) {
  return (
    <p id={id} class="field-error" role={role}>
      {children}
    </p>
  );
}
