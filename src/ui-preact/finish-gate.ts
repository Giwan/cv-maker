import { hasMessage, isPresent } from "../guards.ts";
import type { UiStrings } from "../types/locale.ts";
import type { ConceptFile } from "../types/session.ts";
import type { ExportServices } from "../types/ui/export.ts";

export function finishGateHint(
  concept: ConceptFile,
  exportServices: ExportServices | undefined,
  strings: UiStrings,
): string | null {
  if (!isPresent(exportServices)) return null;
  if (exportServices.hasCurrentExportForDraft(concept)) return null;
  return exportServices.hasExportForDraft(concept)
    ? strings.finish.exportStaleHint
    : strings.finish.exportRequiredHint;
}

export function finishActionDisabled(
  busy: boolean,
  hint: string | null,
): boolean {
  return busy || isPresent(hint);
}

export function privacyBodyText(
  hint: string | null,
  strings: UiStrings,
): string {
  return hasMessage(hint) ? hint : strings.finish.privacyDescription;
}
