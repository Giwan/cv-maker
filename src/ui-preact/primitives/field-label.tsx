import type { FieldLabelProps } from "../../types/ui/primitives.ts";

export function FieldLabel({ children, id }: FieldLabelProps) {
  return <span id={id} class="field-label">{children}</span>;
}
