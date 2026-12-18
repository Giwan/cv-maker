import { MONTH_TOKENS } from "../constants/months.ts";
import type { ResolvedOption } from "../types/locale.ts";
import type { MonthToken } from "../types/months.ts";

export function monthOptions(
  labels: Record<MonthToken, string>,
): ResolvedOption[] {
  return MONTH_TOKENS.map((value) => ({ value, label: labels[value] }));
}
