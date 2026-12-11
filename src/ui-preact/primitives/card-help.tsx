import type { CardHelpProps } from "../../types/ui/primitives.ts";

export function CardHelp({ children }: CardHelpProps) {
  return <p class="card-help">{children}</p>;
}
