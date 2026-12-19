import type { ResolvedOption } from "../../types/locale.ts";

export function isCurrentOption(
  current: string,
  option: ResolvedOption,
): boolean {
  return current === option.value;
}
