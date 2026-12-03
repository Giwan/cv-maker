import { isPresentMarker } from "../../answers.ts";
import { PRESENT } from "../../constants/answers.ts";
import { hasContent, isRecord } from "../../guards.ts";
import type { PeriodDraft } from "../../types/ui/fields.ts";

const YEAR_ONLY = /^\d{4}$/;
const YEAR_MONTH = /^\d{4}-\d{2}$/;

export function toDateInputValue(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (YEAR_ONLY.test(raw)) return `${raw}-01-01`;
  if (YEAR_MONTH.test(raw)) return `${raw}-01`;
  return raw;
}

export function emptyPeriodDraft(): PeriodDraft {
  return { van: "", tot: "", heden: false };
}

export function periodShapeFromValue(value: unknown): PeriodDraft {
  if (!isRecord(value)) return emptyPeriodDraft();
  if (isPresentMarker(value.tot)) {
    return { van: toDateInputValue(value.van), tot: "", heden: true };
  }
  return {
    van: toDateInputValue(value.van),
    tot: toDateInputValue(value.tot),
    heden: false,
  };
}

export function periodReport(draft: PeriodDraft): unknown {
  const van = draft.van.trim();
  const tot = draft.heden ? PRESENT : draft.tot.trim();
  if (!hasContent(van)) return null;
  return { van, tot };
}

export function samePeriodDraft(
  left: PeriodDraft,
  right: PeriodDraft,
): boolean {
  return left.van === right.van && left.tot === right.tot &&
    left.heden === right.heden;
}
