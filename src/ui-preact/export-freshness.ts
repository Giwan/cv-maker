import { hasContent, isPresent } from "../guards.ts";
import { stableJson } from "../stable-json.ts";
import type { ConceptFile } from "../types/session.ts";
import type {
  DraftExportSnapshot,
  ExportServices,
  PdfExportPort,
} from "../types/ui/export.ts";

function answersJson(concept: ConceptFile): string {
  return stableJson(concept.answers);
}

function exportSnapshotFor(concept: ConceptFile): DraftExportSnapshot {
  return {
    draftCreatedAt: concept.meta.createdAt,
    answersJson: answersJson(concept),
  };
}

function snapshotMatchesDraft(
  snapshot: DraftExportSnapshot | null,
  concept: ConceptFile,
): boolean {
  return isPresent(snapshot) &&
    snapshot.draftCreatedAt === concept.meta.createdAt;
}

function snapshotMatchesAnswers(
  snapshot: DraftExportSnapshot | null,
  concept: ConceptFile,
): boolean {
  return snapshotMatchesDraft(snapshot, concept) &&
    snapshot?.answersJson === answersJson(concept);
}

function snapshotHasUnexportedAnswers(
  snapshot: DraftExportSnapshot | null,
  concept: ConceptFile,
): boolean {
  if (!hasContent(concept.answers)) return false;
  return !snapshotMatchesAnswers(snapshot, concept);
}

function createExportFreshness() {
  let lastExportSnapshot: DraftExportSnapshot | null = null;
  return {
    recordSuccessfulExport(concept: ConceptFile): void {
      lastExportSnapshot = exportSnapshotFor(concept);
    },
    hasExportForDraft(concept: ConceptFile): boolean {
      return snapshotMatchesDraft(lastExportSnapshot, concept);
    },
    hasCurrentExportForDraft(concept: ConceptFile): boolean {
      return snapshotMatchesAnswers(lastExportSnapshot, concept);
    },
    hasUnexportedAnswers(concept: ConceptFile): boolean {
      return snapshotHasUnexportedAnswers(lastExportSnapshot, concept);
    },
  };
}

export function createExportServices(port: PdfExportPort): ExportServices {
  const freshness = createExportFreshness();
  return {
    port: {
      writesBeforeReturning: port.writesBeforeReturning,
      exportPdf: async (concept) => {
        const result = await port.exportPdf(concept);
        if (isPresent(result)) freshness.recordSuccessfulExport(concept);
        return result;
      },
    },
    hasExportForDraft: freshness.hasExportForDraft,
    hasCurrentExportForDraft: freshness.hasCurrentExportForDraft,
    hasUnexportedAnswers: freshness.hasUnexportedAnswers,
  };
}

export function hasUnexportedAnswers(
  concept: ConceptFile | null,
  exportServices: ExportServices | undefined,
): boolean {
  if (!isPresent(concept) || !hasContent(concept.answers)) return false;
  if (!isPresent(exportServices)) return true;
  return exportServices.hasUnexportedAnswers(concept);
}

export function canExportConcept(
  concept: ConceptFile | null | undefined,
  exportServices: ExportServices | undefined,
): boolean {
  return isPresent(concept) && isPresent(exportServices);
}
