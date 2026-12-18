import { assertEquals } from "./assert.ts";
import { renderPdf } from "../src/pdf.ts";
import { extractPhoto, findAttachment, loadCvPdf } from "../src/pdf/data.ts";
import { importCvPdf } from "../src/cv-import.ts";
import { sampleResume } from "../scripts/sample-resume.ts";
import { MIME_PNG } from "../src/constants/media.ts";
import {
  CV_EXPORT_KIND,
  MAX_PDF_BYTES,
  PDF_ATTACHMENT,
} from "../src/constants/pdf.ts";
import { QID } from "../src/constants/qids.ts";
import { errorText } from "../src/locales.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { loadPhoto } from "../src/store/photos.ts";
import type { ConceptFile } from "../src/types/session.ts";
import { PDFDocument } from "pdf-lib";

const dataDir = await Deno.makeTempDir({ prefix: "cv-maker-data-" });
Deno.env.set("CV_MAKER_DATA_DIR", dataDir);

const TINY_PNG = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  ),
  (character) => character.charCodeAt(0),
);

function concept(answers: Record<string, unknown>): ConceptFile {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    questions: { id: "nl-standaard", version: 1 },
    answers,
    ui: { lastStepId: "contact" },
    meta: { createdAt: now, updatedAt: now, appVersion: "0.2.0" },
  };
}

async function roundTrip(
  source: ConceptFile,
  photo?: { bytes: Uint8Array; mime: string },
) {
  const { bytes } = await renderPdf({
    resume: sampleResume,
    photo,
    concept: source,
  });
  return await loadCvPdf(bytes);
}

function envelopeWith(overrides: Record<string, unknown>): string {
  return JSON.stringify({
    kind: CV_EXPORT_KIND,
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    source: { app: "CV-Maker", appVersion: "0.2.0" },
    concept: concept({}),
    ...overrides,
  });
}

async function pdfWithAttachment(json: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([100, 100]);
  await doc.attach(new TextEncoder().encode(json), PDF_ATTACHMENT.data);
  return await doc.save();
}

async function loadError(bytes: Uint8Array): Promise<string> {
  try {
    await loadCvPdf(bytes);
    return "";
  } catch (error) {
    return errorText(error, UI_NL_NL);
  }
}

Deno.test("geëxporteerde pdf bevat de conceptgegevens als bijlage", async () => {
  const source = concept({ "basics.name": "Ada Lovelace" });
  const { envelope } = await roundTrip(source);
  assertEquals(envelope.kind, "cv-maker/cv");
  assertEquals(envelope.concept.answers["basics.name"], "Ada Lovelace");
  assertEquals(envelope.concept.ui.lastStepId, "contact");
});

Deno.test("de foto komt byte-identiek terug uit de pdf", async () => {
  const photo = { bytes: TINY_PNG, mime: MIME_PNG };
  const { bytes } = await renderPdf({
    resume: sampleResume,
    photo,
    concept: concept({}),
  });
  const { doc } = await loadCvPdf(bytes);
  const extracted = extractPhoto(doc);
  if (!extracted) throw new Error("verwacht een fotobijlage");
  assertEquals(extracted.mime, MIME_PNG);
  assertEquals([...extracted.bytes], [...TINY_PNG]);
});

Deno.test("een pdf zonder bijlage geeft een Nederlandse fout", async () => {
  const doc = await PDFDocument.create();
  doc.addPage([100, 100]);
  const bytes = await doc.save();
  assertEquals(
    await loadError(bytes),
    "Deze pdf bevat geen CV-gegevens van CV-Maker.",
  );
});

Deno.test("beschadigde cv-gegevens geven een Nederlandse fout", async () => {
  const doc = await PDFDocument.create();
  doc.addPage([100, 100]);
  await doc.attach(
    new TextEncoder().encode("geen json"),
    PDF_ATTACHMENT.data,
  );
  const bytes = await doc.save();
  assertEquals(
    await loadError(bytes),
    "De CV-gegevens in deze pdf zijn beschadigd.",
  );
});

Deno.test("een pdf van een andere maker geeft een Nederlandse fout", async () => {
  const bytes = await pdfWithAttachment(envelopeWith({ kind: "ander/kind" }));
  assertEquals(
    await loadError(bytes),
    "Deze pdf is niet door CV-Maker gemaakt.",
  );
});

Deno.test("een pdf met een andere schemaversie geeft een Nederlandse fout", async () => {
  const bytes = await pdfWithAttachment(envelopeWith({ schemaVersion: 999 }));
  assertEquals(
    await loadError(bytes),
    "Deze CV-pdf is gemaakt met een andere versie van CV-Maker.",
  );
});

Deno.test("een te grote pdf geeft een Nederlandse fout", async () => {
  const bytes = new Uint8Array(MAX_PDF_BYTES + 1);
  assertEquals(await loadError(bytes), "Dit pdf-bestand is te groot.");
});

Deno.test("importCvPdf herstelt antwoorden en foto", async () => {
  const photo = { bytes: TINY_PNG, mime: MIME_PNG };
  const source = concept({ "basics.name": "Ada" });
  const { bytes } = await renderPdf({
    resume: sampleResume,
    photo,
    concept: source,
  });
  const imported = await importCvPdf(bytes);
  assertEquals(imported.concept.answers["basics.name"], "Ada");
  const answer = imported.concept.answers[QID.photo] as
    | { file: string; mime: string }
    | undefined;
  if (!answer?.file) throw new Error("verwacht een foto-antwoord");
  assertEquals(answer.mime, MIME_PNG);
});

Deno.test("importCvPdf slaat de foto byte-identiek op in de datamap", async () => {
  const photo = { bytes: TINY_PNG, mime: MIME_PNG };
  const { bytes } = await renderPdf({
    resume: sampleResume,
    photo,
    concept: concept({}),
  });
  const imported = await importCvPdf(bytes);
  const answer = imported.concept.answers[QID.photo] as
    | { file: string; mime: string }
    | undefined;
  if (!answer?.file) throw new Error("verwacht een foto-antwoord");
  const saved = await loadPhoto(answer.file);
  if (!saved) throw new Error("verwacht een opgeslagen foto");
  assertEquals([...saved], [...TINY_PNG]);
});

Deno.test("findAttachment geeft null voor een ontbrekende bijlage", async () => {
  const { bytes } = await renderPdf({ resume: sampleResume });
  const doc = await PDFDocument.load(bytes);
  assertEquals(findAttachment(doc, PDF_ATTACHMENT.data), null);
});
