import { systemClock } from "../../clock.ts";
import { systemScheduler } from "../../scheduler.ts";
import { MIME_PDF } from "../../constants/media.ts";
import { isPresent } from "../../guards.ts";
import { exportPdfBaseName, pdfFileName } from "../../naming.ts";
import { portablePhotoReference } from "../../photo-reference.ts";
import type { ExportedConceptPdf } from "../../types/application.ts";
import type { Clock } from "../../types/clock.ts";
import type {
  BrowserDownloadDestinationOptions,
  BrowserExportPortOptions,
} from "../../types/runtime-browser.ts";
import type { ConceptFile } from "../../types/session.ts";
import type {
  PdfExportDestination,
  PdfExportInput,
  PdfExportPort as PdfExportDestinationPort,
} from "../../types/storage.ts";
import type {
  PdfExportPort,
  PdfExportResult,
  SavePickerFileHandle,
  ShowSaveFilePicker,
} from "../../types/ui/export.ts";
import { installedDocumentWithBody } from "./browser-document.ts";
import { conceptPhotoInput } from "./concept-photo-input.ts";

const PICKER_START_IN_DOWNLOADS = "downloads";
const DOWNLOAD_OBJECT_URL_GRACE_MS = 10_000;

function isPickerCancellation(cause: unknown): boolean {
  return cause instanceof DOMException && cause.code === DOMException.ABORT_ERR;
}

function installedSavePicker(): ShowSaveFilePicker | null {
  const scope = globalThis as { showSaveFilePicker?: ShowSaveFilePicker };
  const picker = scope.showSaveFilePicker;
  if (!isPresent(picker)) return null;
  return (options) => picker.call(scope, options);
}

function downloadFileName(input: PdfExportInput, clock: Clock): string {
  return pdfFileName(exportPdfBaseName(input.suggestedBaseName, clock.now()));
}

function downloadAnchor(
  doc: Document,
  objectUrl: string,
  fileName: string,
): HTMLAnchorElement {
  const anchor = doc.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  return anchor;
}

function clickDownload(anchor: HTMLAnchorElement, doc: Document): void {
  doc.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
  }
}

function revokeAfterDownloadStart(
  options: BrowserDownloadDestinationOptions,
  objectUrl: string,
): void {
  const scheduler = options.scheduler ?? systemScheduler();
  scheduler.setTimeout(
    () => options.urls.revoke(objectUrl),
    DOWNLOAD_OBJECT_URL_GRACE_MS,
  );
}

function offerDownload(
  input: PdfExportInput,
  options: BrowserDownloadDestinationOptions,
): PdfExportDestination {
  const fileName = downloadFileName(input, options.clock ?? systemClock);
  const objectUrl = options.urls.create(input.bytes, MIME_PDF);
  try {
    clickDownload(
      downloadAnchor(options.document, objectUrl, fileName),
      options.document,
    );
  } catch (cause) {
    options.urls.revoke(objectUrl);
    throw cause;
  }
  revokeAfterDownloadStart(options, objectUrl);
  return { fileName };
}

export function createBrowserDownloadDestination(
  options: BrowserDownloadDestinationOptions,
): PdfExportDestinationPort {
  return {
    exportPdf: (input) =>
      Promise.resolve().then(() => offerDownload(input, options)),
  };
}

async function writeToHandle(
  handle: SavePickerFileHandle,
  bytes: Uint8Array,
): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(bytes);
  await writable.close();
}

async function pickTarget(
  picker: ShowSaveFilePicker,
  fileName: string,
): Promise<SavePickerFileHandle | null> {
  try {
    return await picker({
      startIn: PICKER_START_IN_DOWNLOADS,
      suggestedName: fileName,
    });
  } catch (cause) {
    if (isPickerCancellation(cause)) return null;
    throw cause;
  }
}

async function offerThroughPicker(
  input: PdfExportInput,
  picker: ShowSaveFilePicker,
  clock: Clock,
): Promise<PdfExportDestination | null> {
  const handle = await pickTarget(picker, downloadFileName(input, clock));
  if (!isPresent(handle)) return null;
  await writeToHandle(handle, input.bytes);
  return { fileName: handle.name };
}

export function createSavePickerDestination(
  picker: ShowSaveFilePicker,
  clock: Clock = systemClock,
): PdfExportDestinationPort {
  return {
    exportPdf: (input) => offerThroughPicker(input, picker, clock),
  };
}

function exportDocument(options: BrowserExportPortOptions): Document | null {
  return isPresent(options.document)
    ? options.document
    : installedDocumentWithBody();
}

function uiExportResult(
  exported: ExportedConceptPdf,
  pickerWritten: boolean,
): PdfExportResult {
  return {
    pageCount: exported.pageCount,
    fileName: exported.fileName,
    written: pickerWritten,
  };
}

async function exportInBrowser(
  concept: ConceptFile,
  options: BrowserExportPortOptions,
  destination: PdfExportDestinationPort,
  clock: Clock,
  pickerWritten: boolean,
): Promise<PdfExportResult | null> {
  const [useCase, photo] = await Promise.all([
    import("../../application/export-concept-pdf.ts"),
    conceptPhotoInput(concept, options.photoPort),
  ]);
  const view = options.view();
  const exported = await useCase.exportConceptPdf({
    concept,
    questions: view.questions,
    locale: view.locale,
    photo,
    clock,
    resolvePhotoReference: portablePhotoReference,
    destination,
  });
  if (!isPresent(exported)) return null;
  return uiExportResult(exported, pickerWritten);
}

export function createBrowserExportPort(
  options: BrowserExportPortOptions,
): PdfExportPort | null {
  const doc = exportDocument(options);
  if (!isPresent(options.urls) || !isPresent(doc)) return null;
  const clock = options.clock ?? systemClock;
  const picker = installedSavePicker();
  const pickerAvailable = isPresent(picker);
  const destination = pickerAvailable
    ? createSavePickerDestination(picker, clock)
    : createBrowserDownloadDestination({
      urls: options.urls,
      document: doc,
      clock,
      scheduler: options.scheduler,
    });
  return {
    writesBeforeReturning: pickerAvailable,
    exportPdf: (concept) =>
      exportInBrowser(concept, options, destination, clock, pickerAvailable),
  };
}
