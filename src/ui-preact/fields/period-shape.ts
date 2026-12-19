import { isPresentMarker } from "../../answers.ts";
import { isYearInputValid } from "../../application/answer-validation.ts";
import { PRESENT } from "../../constants/answers.ts";
import { MONTH_TOKENS } from "../../constants/months.ts";
import { hasContent, isRecord, orElse } from "../../guards.ts";
import type { ResolvedQuestion } from "../../types/questions.ts";
import type {
  PeriodDraft,
  PeriodEndpointDraft,
} from "../../types/ui/fields.ts";

const YEAR_ONLY = /^\d{4}$/;
const YEAR_MONTH = /^\d{4}-\d{2}/;

function emptyEndpoint(): PeriodEndpointDraft {
  return { month: "", year: "" };
}

function endpointFromValue(value: unknown): PeriodEndpointDraft {
  const raw = String(orElse(value, "")).trim();
  if (YEAR_MONTH.test(raw)) {
    return { month: raw.slice(5, 7), year: raw.slice(0, 4) };
  }
  if (YEAR_ONLY.test(raw)) return { month: "", year: raw };
  return emptyEndpoint();
}

function isKnownMonth(month: string): boolean {
  return (MONTH_TOKENS as readonly string[]).includes(month);
}

function endpointReport(
  question: ResolvedQuestion,
  endpoint: PeriodEndpointDraft,
): string {
  const year = endpoint.year.trim();
  if (!hasContent(year) || !isYearInputValid(question, year)) return "";
  const month = isKnownMonth(endpoint.month) ? endpoint.month : "";
  return hasContent(month) ? `${year}-${month}` : year;
}

export function emptyPeriodDraft(): PeriodDraft {
  return { van: emptyEndpoint(), tot: emptyEndpoint(), heden: false };
}

export function periodShapeFromValue(value: unknown): PeriodDraft {
  if (!isRecord(value)) return emptyPeriodDraft();
  if (isPresentMarker(value.tot)) {
    return {
      van: endpointFromValue(value.van),
      tot: emptyEndpoint(),
      heden: true,
    };
  }
  return {
    van: endpointFromValue(value.van),
    tot: endpointFromValue(value.tot),
    heden: false,
  };
}

export function periodReport(
  question: ResolvedQuestion,
  draft: PeriodDraft,
): unknown {
  const van = endpointReport(question, draft.van);
  const tot = draft.heden ? PRESENT : endpointReport(question, draft.tot);
  if (!hasContent(van)) return null;
  return { van, tot };
}

function sameEndpoint(
  left: PeriodEndpointDraft,
  right: PeriodEndpointDraft,
): boolean {
  return left.month === right.month && left.year === right.year;
}

export function samePeriodDraft(
  left: PeriodDraft,
  right: PeriodDraft,
): boolean {
  return sameEndpoint(left.van, right.van) &&
    sameEndpoint(left.tot, right.tot) &&
    left.heden === right.heden;
}
