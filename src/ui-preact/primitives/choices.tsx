import type { ChoicesProps } from "../../types/ui/primitives.ts";

export function Choices({ children, role, labelledBy }: ChoicesProps) {
  return (
    <div class="choices" role={role} aria-labelledby={labelledBy}>
      {children}
    </div>
  );
}
