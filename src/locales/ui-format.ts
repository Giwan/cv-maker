import { hasContent, isNonEmptyString } from "../guards.ts";
import type { ImportSummaryLabels } from "../types/locale.ts";
import type { ImportSummary } from "../types/session.ts";

export function createStoredDateText(
  intlLocale: string,
  unknownDate: string,
): (updatedAt: string | undefined) => string {
  return function storedDateText(updatedAt) {
    if (!isNonEmptyString(updatedAt)) return unknownDate;
    const time = new Date(updatedAt).getTime();
    return Number.isNaN(time)
      ? unknownDate
      : new Date(time).toLocaleString(intlLocale);
  };
}

export function createImportSummaryParts(
  labels: ImportSummaryLabels,
): (
  summary: Pick<ImportSummary, "added" | "changed" | "removed">,
) => string[] {
  return function importSummaryParts(summary) {
    const parts: string[] = [];
    if (hasContent(summary.added)) {
      parts.push(`${summary.added.length} ${labels.added}`);
    }
    if (hasContent(summary.changed)) {
      parts.push(`${summary.changed.length} ${labels.changed}`);
    }
    if (hasContent(summary.removed)) {
      parts.push(`${summary.removed.length} ${labels.removed}`);
    }
    return parts;
  };
}
