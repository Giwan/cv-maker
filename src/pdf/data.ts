import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRawStream,
  PDFRef,
} from "pdf-lib";
import { systemClock } from "../clock.ts";
import { MIME_JSON, PHOTO_MIME_TYPES } from "../constants/media.ts";
import {
  CV_EXPORT_KIND,
  MAX_PDF_BYTES,
  PDF_ATTACHMENT,
  PDF_KEY,
} from "../constants/pdf.ts";
import { SCHEMA_VERSION } from "../constants/schema.ts";
import { assert, isPresent, isRecord } from "../guards.ts";
import { extensionForMime, mimeForFile } from "../media.ts";
import type { Clock } from "../types/clock.ts";
import type { PhotoInput } from "../types/pdf.ts";
import type { ConceptFile, CvExport } from "../types/session.ts";
import { APP_NAME, APP_VERSION } from "../version.ts";

export function cvExportEnvelope(
  concept: ConceptFile,
  clock: Clock = systemClock,
): CvExport {
  return {
    kind: CV_EXPORT_KIND,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: clock.now().toISOString(),
    source: { app: APP_NAME, appVersion: APP_VERSION },
    concept,
  };
}

function photoAttachmentName(mime: string): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${extensionForMime(mime)}`;
}

const PHOTO_ATTACHMENT_NAMES = PHOTO_MIME_TYPES.map(photoAttachmentName);

function isPhotoAttachmentName(name: string): boolean {
  return PHOTO_ATTACHMENT_NAMES.includes(name);
}

export async function embedCvData(
  doc: PDFDocument,
  concept: ConceptFile,
  photo?: PhotoInput,
  clock: Clock = systemClock,
): Promise<void> {
  const json = new TextEncoder().encode(
    JSON.stringify(cvExportEnvelope(concept, clock)),
  );
  await doc.attach(json, PDF_ATTACHMENT.data, {
    mimeType: MIME_JSON,
    description:
      "CV-Maker-gegevens om dit curriculum vitae opnieuw te bewerken",
  });
  if (isPresent(photo)) {
    await doc.attach(photo.bytes, photoAttachmentName(photo.mime), {
      mimeType: photo.mime,
    });
  }
}

function embeddedFilesTree(doc: PDFDocument): PDFDict | undefined {
  const names = doc.catalog.lookupMaybe(PDFName.of(PDF_KEY.names), PDFDict);
  return names?.lookupMaybe(PDFName.of(PDF_KEY.embeddedFiles), PDFDict);
}

function embeddedEntries(doc: PDFDocument): PDFArray | undefined {
  return embeddedFilesTree(doc)?.lookupMaybe(
    PDFName.of(PDF_KEY.names),
    PDFArray,
  );
}

function entryName(entries: PDFArray, index: number): string | null {
  const object = entries.get(index);
  if (object instanceof PDFHexString) return object.decodeText();
  return null;
}

function fileSpecStream(doc: PDFDocument, spec: PDFDict): PDFRawStream | null {
  const ef = spec.lookupMaybe(PDFName.of(PDF_KEY.ef), PDFDict);
  if (!isPresent(ef)) return null;
  const object = ef.get(PDFName.of(PDF_KEY.f));
  const stream = object instanceof PDFRef ? doc.context.lookup(object) : object;
  return stream instanceof PDFRawStream ? stream : null;
}

function fileSpecForEntry(
  doc: PDFDocument,
  entries: PDFArray,
  index: number,
): PDFDict | undefined {
  const object = entries.get(index);
  const resolved = object instanceof PDFRef
    ? doc.context.lookup(object)
    : object;
  return resolved instanceof PDFDict ? resolved : undefined;
}

function decodeStream(stream: PDFRawStream): Uint8Array {
  return decodePDFRawStream(stream).decode();
}

function streamForEntry(
  doc: PDFDocument,
  entries: PDFArray,
  index: number,
): PDFRawStream | null {
  const spec = fileSpecForEntry(doc, entries, index + 1);
  if (!isPresent(spec)) return null;
  return fileSpecStream(doc, spec);
}

function nameIndices(entries: PDFArray): number[] {
  const indices: number[] = [];
  for (let index = 0; index < entries.size(); index += 2) indices.push(index);
  return indices;
}

function attachmentPairAt(
  doc: PDFDocument,
  entries: PDFArray,
  index: number,
): [string, Uint8Array] | null {
  const name = entryName(entries, index);
  if (!isPresent(name)) return null;
  const stream = streamForEntry(doc, entries, index);
  if (!isPresent(stream)) return null;
  return [name, decodeStream(stream)];
}

function embeddedAttachments(doc: PDFDocument): Map<string, Uint8Array> {
  const entries = embeddedEntries(doc);
  if (!isPresent(entries)) return new Map();
  const pairs = nameIndices(entries)
    .map((index) => attachmentPairAt(doc, entries, index))
    .filter(isPresent);
  return new Map(pairs);
}

export function findAttachment(
  doc: PDFDocument,
  name: string,
): Uint8Array | null {
  return embeddedAttachments(doc).get(name) ?? null;
}

const DAMAGED_DATA_MESSAGE = "De CV-gegevens in deze pdf zijn beschadigd.";

function isCvExportKind(record: Record<string, unknown>): boolean {
  return record.kind === CV_EXPORT_KIND;
}

function isCurrentSchemaVersion(record: Record<string, unknown>): boolean {
  return record.schemaVersion === SCHEMA_VERSION;
}

function hasCompleteConcept(record: Record<string, unknown>): boolean {
  const concept = record.concept;
  return isRecord(concept) && isRecord(concept.answers) &&
    isRecord(concept.meta) && isRecord(concept.ui);
}

function isCvExport(parsed: unknown): parsed is CvExport {
  return isRecord(parsed) && isCvExportKind(parsed) &&
    isCurrentSchemaVersion(parsed) && hasCompleteConcept(parsed);
}

function decodeJson(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error(DAMAGED_DATA_MESSAGE);
  }
}

function parseEnvelope(bytes: Uint8Array): CvExport {
  const parsed = decodeJson(bytes);
  assert(isRecord(parsed), DAMAGED_DATA_MESSAGE);
  assert(isCvExportKind(parsed), "Deze pdf is niet door CV-Maker gemaakt.");
  assert(
    isCurrentSchemaVersion(parsed),
    "Deze CV-pdf is gemaakt met een andere versie van CV-Maker.",
  );
  assert(isCvExport(parsed), DAMAGED_DATA_MESSAGE);
  return parsed;
}

async function parsePdf(bytes: Uint8Array): Promise<PDFDocument> {
  assert(bytes.byteLength <= MAX_PDF_BYTES, "Dit pdf-bestand is te groot.");
  try {
    return await PDFDocument.load(bytes, { ignoreEncryption: true });
  } catch {
    throw new Error("Dit bestand is geen geldige pdf.");
  }
}

export async function loadCvPdf(
  bytes: Uint8Array,
): Promise<{ doc: PDFDocument; envelope: CvExport }> {
  const doc = await parsePdf(bytes);
  const raw = findAttachment(doc, PDF_ATTACHMENT.data);
  assert(isPresent(raw), "Deze pdf bevat geen CV-gegevens van CV-Maker.");
  return { doc, envelope: parseEnvelope(raw) };
}

export function extractPhoto(doc: PDFDocument): PhotoInput | null {
  for (const [name, bytes] of embeddedAttachments(doc)) {
    if (isPhotoAttachmentName(name)) return { bytes, mime: mimeForFile(name) };
  }
  return null;
}
