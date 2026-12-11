import type { ActionsProps } from "../../types/ui/primitives.ts";

function actionsClass(stacked: boolean): string {
  return stacked ? "actions actions--stack" : "actions";
}

export function Actions({ children, stacked = false }: ActionsProps) {
  return <div class={actionsClass(stacked)}>{children}</div>;
}
