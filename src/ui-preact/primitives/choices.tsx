import type { ChoicesProps } from "../../types/ui/primitives.ts";

export function Choices(
  { children, role, labelledBy, describedBy }: ChoicesProps,
) {
  return (
    <div
      class="choices"
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
    >
      {children}
    </div>
  );
}
