import type { CardHelpProps } from "../../types/ui/primitives.ts";

export function CardHelp({ children, id }: CardHelpProps) {
  return <p class="card-help" id={id}>{children}</p>;
}
