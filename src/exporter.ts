import { exportConceptPdf } from "./application/export-concept-pdf.ts";
import { renderConceptPdf } from "./application/render-concept-pdf.ts";
import { systemClock } from "./clock.ts";
import { assert, isPresent } from "./guards.ts";
import {
  createDesktopPdfExportPort,
  filePdfWriter,
} from "./runtime/desktop/pdf-export.ts";
import { nativePdfTargetChooser } from "./runtime/desktop/save-dialog.ts";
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
import type { PdfSaveTargetChooser } from "./types/save-dialog.ts";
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

async function exportToDesktop(
  concept: ConceptFile,
  clock: Clock,
  writer: PdfWriter,
  chooseTarget: PdfSaveTargetChooser,
): Promise<DesktopExportedConceptPdf | null> {
  const questions = await loadQuestions();
  const photo = await photoStore.readFor(concept);
  const exported = await exportConceptPdf({
    concept,
    questions,
    photo,
    clock,
    resolvePhotoReference: desktopPhotoReference,
    destination: createDesktopPdfExportPort(clock, writer, chooseTarget),
  });
  if (!isPresent(exported)) return null;
  assert(hasExportPath(exported), "De desktop-export gaf geen pad terug.");
  return exported;
}

function sessionResult(exported: DesktopExportedConceptPdf): SessionResult {
  return { path: exported.path, pageCount: exported.pageCount };
}

export async function exportSessionWithSaveDialog(
  concept: ConceptFile,
  clock: Clock = systemClock,
  writer: PdfWriter = filePdfWriter,
  chooseTarget: PdfSaveTargetChooser = nativePdfTargetChooser(),
): Promise<SessionResult | null> {
  const exported = await exportToDesktop(concept, clock, writer, chooseTarget);
  return isPresent(exported) ? sessionResult(exported) : null;
}

export async function finishSessionWithSaveDialog(
  concept: ConceptFile,
  clock: Clock = systemClock,
  writer: PdfWriter = filePdfWriter,
  chooseTarget: PdfSaveTargetChooser = nativePdfTargetChooser(),
): Promise<SessionResult | null> {
  const result = await exportSessionWithSaveDialog(
    concept,
    clock,
    writer,
    chooseTarget,
  );
  if (!isPresent(result)) return null;
  await conceptStore.clear();
  return result;
}
