import type { LoadingProps } from "../../types/ui/primitives.ts";
import { ARIA_ROLE } from "../../constants/ui.ts";

export function Loading({ children }: LoadingProps) {
  return <p class="loading" role={ARIA_ROLE.status}>{children}</p>;
}
