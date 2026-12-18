import { PDFDocument } from "pdf-lib";
import { assert, assertEquals } from "./assert.ts";
import {
  errorMessage,
  fixtureConcept,
  jpegPhoto,
  pdfWithAttachments,
  pdfWithConcept,
  TINY_PNG,
} from "./char-pdf-fixtures.ts";
import {
  MIME_JPEG,
  MIME_PNG,
  PHOTO_EXTENSION,
} from "../src/constants/media.ts";
import { CV_EXPORT_KIND, PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { isPresent } from "../src/guards.ts";
import {
  cvExportEnvelope,
  embedCvData,
  extractPhoto,
  findAttachment,
  loadCvPdf,
} from "../src/pdf/data.ts";
import { systemClock } from "../src/clock.ts";
import { PDF_NL_NL } from "../src/locales/pdf-nl-NL.ts";
import { APP_NAME, APP_VERSION } from "../src/version.ts";

const DAMAGED_DATA_MESSAGE = "De CV-gegevens in deze pdf zijn beschadigd.";

function assertCurrentTimestamp(
  value: string,
  before: number,
  after: number,
): void {
  const timestamp = Date.parse(value);
  assert(!Number.isNaN(timestamp), "exportedAt is geen ISO-datetime");
  assert(timestamp >= before, "exportedAt ligt voor de export");
  assert(timestamp <= after, "exportedAt ligt na de export");
}

function photoAttachmentName(extension: string): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${extension}`;
}

function validEnvelopeWithConcept(concept: unknown): string {
  return JSON.stringify({
    kind: CV_EXPORT_KIND,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: "2026-01-01T12:00:00.000Z",
    source: { app: APP_NAME, appVersion: APP_VERSION },
    concept,
  });
}

Deno.test("cvExportEnvelope describes the current maker format and source", () => {
  const concept = fixtureConcept();
  const before = Date.now();
  const envelope = cvExportEnvelope(concept);
  const after = Date.now();

  assertEquals(envelope.kind, CV_EXPORT_KIND);
  assertEquals(envelope.schemaVersion, SCHEMA_VERSION);
  assertEquals(envelope.source, { app: APP_NAME, appVersion: APP_VERSION });
  assertEquals(envelope.concept, concept);
  assert(envelope.concept === concept, "de envelope kopieert het concept niet");
  assertCurrentTimestamp(envelope.exportedAt, before, after);
});

Deno.test("attachments use cv-data.json and mime-derived photo file names", async () => {
  const concept = fixtureConcept();
  const photo = jpegPhoto();
  const doc = await PDFDocument.create();
  doc.addPage([100, 100]);
  await embedCvData({
    doc,
    concept,
    photo,
    clock: systemClock,
    strings: PDF_NL_NL,
  });
  const saved = await doc.save();
  const loaded = await PDFDocument.load(saved);

  const data = findAttachment(loaded, PDF_ATTACHMENT.data);
  if (!isPresent(data)) throw new Error("cv-data.json ontbreekt");
  assertEquals(JSON.parse(new TextDecoder().decode(data)).kind, CV_EXPORT_KIND);

  const jpegName = photoAttachmentName(PHOTO_EXTENSION[MIME_JPEG]);
  const pngName = photoAttachmentName(PHOTO_EXTENSION[MIME_PNG]);
  assertEquals([...(findAttachment(loaded, jpegName) ?? [])], [...photo.bytes]);
  assertEquals(findAttachment(loaded, pngName), null);
});

Deno.test("loadCvPdf accepts a shallow concept without validating draft details", async () => {
  const shallowConcept = { answers: {}, meta: {}, ui: {} };
  const bytes = await pdfWithAttachments(
    validEnvelopeWithConcept(shallowConcept),
  );
  const { envelope } = await loadCvPdf(bytes);

  assertEquals(envelope.concept, shallowConcept);
});

Deno.test("valid json with the wrong shape is reported as damaged cv data", async () => {
  const incompleteConcept = validEnvelopeWithConcept({ meta: {}, ui: {} });
  const payloads = ["null", "[]", incompleteConcept];

  for (const payload of payloads) {
    const bytes = await pdfWithAttachments(payload);
    assertEquals(
      await errorMessage(() => loadCvPdf(bytes)),
      DAMAGED_DATA_MESSAGE,
    );
  }
});

Deno.test("malformed non-pdf input is rejected with the invalid pdf message", async () => {
  const inputs = [
    new Uint8Array(),
    new TextEncoder().encode("this is not a pdf"),
  ];

  for (const bytes of inputs) {
    assertEquals(
      await errorMessage(() => loadCvPdf(bytes)),
      "Dit bestand is geen geldige pdf.",
    );
  }
});

Deno.test("extractPhoto ignores photo attachments with unsupported file extensions", async () => {
  const bytes = await pdfWithConcept(fixtureConcept(), [
    {
      name: photoAttachmentName("webp"),
      bytes: TINY_PNG,
      mime: "image/webp",
    },
  ]);
  const { doc } = await loadCvPdf(bytes);

  assertEquals(extractPhoto(doc), null);
});
