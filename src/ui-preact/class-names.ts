import { hasMessage } from "../guards.ts";

export function classNames(
  ...classes: (string | undefined)[]
): string {
  return classes.filter(hasMessage).join(" ");
}
