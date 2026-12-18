import { exportConceptPdf } from "./application/export-concept-pdf.ts";
import { renderConceptPdf } from "./application/render-concept-pdf.ts";
import { resolveQuestionSet } from "./application/resolve-questions.ts";
import { systemClock } from "./clock.ts";
import { DEFAULT_LOCALE } from "./constants/locale.ts";
import { UI_ERROR } from "./constants/errors.ts";
import { codedError } from "./coded-error.ts";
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
  DesktopSessionOptions,
  ExportedConceptPdf,
  RenderSessionOptions,
} from "./types/application.ts";
import type { Locale } from "./types/locale.ts";
import type { ResolvedQuestionSet } from "./types/questions.ts";
import type {
  ConceptFile,
  RenderedPdf,
  SessionResult,
} from "./types/session.ts";

export { filePdfWriter } from "./runtime/desktop/pdf-export.ts";

async function resolvedQuestions(
  options: RenderSessionOptions,
  locale: Locale,
): Promise<ResolvedQuestionSet> {
  const set = options.questions ?? (await loadQuestions());
  return resolveQuestionSet(set, locale);
}

export async function renderSession(
  concept: ConceptFile,
  options: RenderSessionOptions = {},
): Promise<RenderedPdf> {
  const clock = options.clock ?? systemClock;
  const locale = options.locale ?? DEFAULT_LOCALE;
  const photo = await photoStore.readFor(concept);
  return await renderConceptPdf({
    concept,
    questions: await resolvedQuestions(options, locale),
    photo,
    clock,
    resolvePhotoReference: desktopPhotoReference,
    locale,
  });
}

function hasExportPath(
  exported: ExportedConceptPdf,
): exported is DesktopExportedConceptPdf {
  return isPresent(exported.path);
}

async function exportToDesktop(
  concept: ConceptFile,
  options: DesktopSessionOptions,
): Promise<DesktopExportedConceptPdf | null> {
  const clock = options.clock ?? systemClock;
  const locale = options.locale ?? DEFAULT_LOCALE;
  const photo = await photoStore.readFor(concept);
  const exported = await exportConceptPdf({
    concept,
    questions: await resolvedQuestions(options, locale),
    locale,
    photo,
    clock,
    resolvePhotoReference: desktopPhotoReference,
    destination: createDesktopPdfExportPort(
      clock,
      options.writer ?? filePdfWriter,
      options.chooseTarget ?? nativePdfTargetChooser({ locale }),
    ),
  });
  if (!isPresent(exported)) return null;
  assert(hasExportPath(exported), codedError(UI_ERROR.exportMissingPath));
  return exported;
}

function sessionResult(exported: DesktopExportedConceptPdf): SessionResult {
  return { path: exported.path, pageCount: exported.pageCount };
}

export async function exportSessionWithSaveDialog(
  concept: ConceptFile,
  options: DesktopSessionOptions = {},
): Promise<SessionResult | null> {
  const exported = await exportToDesktop(concept, options);
  return isPresent(exported) ? sessionResult(exported) : null;
}

export async function finishSessionWithSaveDialog(
  concept: ConceptFile,
  options: DesktopSessionOptions = {},
): Promise<SessionResult | null> {
  const result = await exportSessionWithSaveDialog(concept, options);
  if (!isPresent(result)) return null;
  await conceptStore.clear();
  return result;
}
