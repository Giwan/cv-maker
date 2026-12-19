import type { OptionItemProps } from "../../types/ui/primitives.ts";

export function OptionItem({ option }: OptionItemProps) {
  return <option value={option.value}>{option.label}</option>;
}
