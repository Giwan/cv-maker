import { systemClock } from "../../clock.ts";
import { MIME_PDF } from "../../constants/media.ts";
import { assert, isPresent } from "../../guards.ts";
import { exportPdfBaseName, pdfFileName } from "../../naming.ts";
import { portablePhotoReference } from "../../photo-reference.ts";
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
import type { PdfExportPort, PdfExportResult } from "../../types/ui/export.ts";
import { conceptPhotoInput } from "./concept-photo-input.ts";

function installedDocument(): Document | null {
  const candidate = (globalThis as { document?: Document }).document;
  return isPresent(candidate?.createElement) && isPresent(candidate.body)
    ? candidate
    : null;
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
  } finally {
    options.urls.revoke(objectUrl);
  }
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

function exportDocument(options: BrowserExportPortOptions): Document | null {
  return isPresent(options.document) ? options.document : installedDocument();
}

async function exportInBrowser(
  concept: ConceptFile,
  options: BrowserExportPortOptions,
  destination: PdfExportDestinationPort,
  clock: Clock,
): Promise<PdfExportResult> {
  const [useCase, photo] = await Promise.all([
    import("../../application/export-concept-pdf.ts"),
    conceptPhotoInput(concept, options.photoPort),
  ]);
  const exported = await useCase.exportConceptPdf({
    concept,
    questions: options.questions,
    photo,
    clock,
    resolvePhotoReference: portablePhotoReference,
    destination,
  });
  assert(isPresent(exported), "De pdf-export is afgebroken.");
  return { pageCount: exported.pageCount, fileName: exported.fileName };
}

export function createBrowserExportPort(
  options: BrowserExportPortOptions,
): PdfExportPort | null {
  const doc = exportDocument(options);
  if (!isPresent(options.urls) || !isPresent(doc)) return null;
  const clock = options.clock ?? systemClock;
  const destination = createBrowserDownloadDestination({
    urls: options.urls,
    document: doc,
    clock,
  });
  return {
    exportPdf: (concept) =>
      exportInBrowser(concept, options, destination, clock),
  };
}
