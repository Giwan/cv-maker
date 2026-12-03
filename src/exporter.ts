import { exportConceptPdf } from "./application/export-concept-pdf.ts";
import { renderConceptPdf } from "./application/render-concept-pdf.ts";
import { systemClock } from "./clock.ts";
import { assert, isPresent } from "./guards.ts";
import {
  createDesktopPdfExportPort,
  filePdfWriter,
} from "./runtime/desktop/pdf-export.ts";
import { desktopPhotoReference } from "./runtime/desktop/photo-reference.ts";
import { conceptStore } from "./store/concept.ts";
import { photoStore } from "./store/photos.ts";
import { loadQuestions } from "./store/questions.ts";
import type {
  DesktopExportedConceptPdf,
  ExportedConceptPdf,
} from "./types/application.ts";
import type { Clock } from "./types/clock.ts";
import type { QuestionSet } from "./types/questions.ts";
import type { PdfWriter } from "./types/storage.ts";
import type {
  ConceptFile,
  RenderedPdf,
  SessionResult,
} from "./types/session.ts";

export { filePdfWriter } from "./runtime/desktop/pdf-export.ts";

export async function renderSession(
  concept: ConceptFile,
  questions?: QuestionSet,
  clock: Clock = systemClock,
): Promise<RenderedPdf> {
  const set = questions ?? (await loadQuestions());
  const photo = await photoStore.readFor(concept);
  return await renderConceptPdf(
    concept,
    set,
    photo,
    clock,
    desktopPhotoReference,
  );
}

function hasExportPath(
  exported: ExportedConceptPdf,
): exported is DesktopExportedConceptPdf {
  return isPresent(exported.path);
}

function requireDesktopExport(
  exported: ExportedConceptPdf | null,
): DesktopExportedConceptPdf {
  assert(isPresent(exported), "De pdf-export is afgebroken.");
  assert(hasExportPath(exported), "De desktop-export gaf geen pad terug.");
  return exported;
}

export async function exportSession(
  concept: ConceptFile,
  clock: Clock = systemClock,
  writer: PdfWriter = filePdfWriter,
): Promise<SessionResult> {
  const questions = await loadQuestions();
  const photo = await photoStore.readFor(concept);
  const exported = requireDesktopExport(
    await exportConceptPdf({
      concept,
      questions,
      photo,
      clock,
      resolvePhotoReference: desktopPhotoReference,
      destination: createDesktopPdfExportPort(clock, writer),
    }),
  );
  return { path: exported.path, pageCount: exported.pageCount };
}

export async function finishSession(
  concept: ConceptFile,
  clock: Clock = systemClock,
): Promise<SessionResult> {
  const result = await exportSession(concept, clock);
  await conceptStore.clear();
  return result;
}
