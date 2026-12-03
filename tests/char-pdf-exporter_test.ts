import { assert, assertEquals } from "./assert.ts";
import {
  FIXTURE_PHOTO_FILE,
  fixtureConcept,
  fixtureConceptWithoutPhoto,
  fixtureQuestions,
  TINY_PNG,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import { readContentStreams } from "./pdf-content.ts";
import { parseTextPositions } from "./pdf-shapes.ts";
import {
  exportSession,
  finishSession,
  renderSession,
} from "../src/exporter.ts";
import { MIME_PNG } from "../src/constants/media.ts";
import { QID } from "../src/constants/qids.ts";
import { timestamp } from "../src/naming.ts";
import { joinPath, photoPath } from "../src/paths.ts";
import { extractPhoto, loadCvPdf } from "../src/pdf/data.ts";
import { loadConcept, saveConcept } from "../src/store/concept.ts";
import { loadPhoto } from "../src/store/photos.ts";
import type { ConceptFile } from "../src/types/session.ts";

async function firstPageText(
  bytes: Uint8Array,
): Promise<Map<string, { x: number; y: number }>> {
  const [stream] = await readContentStreams(bytes);
  return parseTextPositions(stream ?? "");
}

function fileNameOf(path: string): string {
  return path.split(/[\\/]/).pop() ?? "";
}

async function createTimestampCollisions(
  directory: string,
  concept: ConceptFile,
): Promise<void> {
  const name = String(concept.answers[QID.name] ?? "CV");
  for (const offset of [0, 1]) {
    const moment = new Date(Date.now() + offset * 60_000);
    const base = `CV - ${name} - ${timestamp(moment)}`;
    await Deno.writeFile(joinPath(directory, `${base}.pdf`), new Uint8Array());
  }
}

Deno.test("renderSession maps answers, renders their text and embeds the untouched concept", async () => {
  await withTempDirs(async () => {
    const concept = fixtureConceptWithoutPhoto();
    const rendered = await renderSession(concept, fixtureQuestions());
    const { envelope } = await loadCvPdf(rendered.bytes);
    const positions = await firstPageText(rendered.bytes);

    assertEquals(rendered.pageCount, 1);
    assertEquals(envelope.concept, concept);
    assert(positions.has("ADA EXAMPLE"), "de naam ontbreekt in de PDF");
    assert(positions.has("Fixture Labs"), "de werkgever ontbreekt in de PDF");
    assert(positions.has("2021-03 – heden"), "de lopende periode ontbreekt");
    assert(positions.has("Example Institute"), "de opleiding ontbreekt");
  });
});

Deno.test("renderSession silently renders without a photo when the referenced file is missing", async () => {
  await withTempDirs(async () => {
    const rendered = await renderSession(fixtureConcept(), fixtureQuestions());
    const { doc } = await loadCvPdf(rendered.bytes);

    assertEquals(rendered.pageCount, 1);
    assertEquals(extractPhoto(doc), null);
  });
});

Deno.test("renderSession retrieves the referenced photo file and embeds its bytes", async () => {
  await withTempDirs(async () => {
    await Deno.writeFile(photoPath(FIXTURE_PHOTO_FILE), TINY_PNG);
    const rendered = await renderSession(fixtureConcept(), fixtureQuestions());
    const { doc } = await loadCvPdf(rendered.bytes);
    const photo = extractPhoto(doc);

    assertEquals(photo?.mime, MIME_PNG);
    assertEquals([...(photo?.bytes ?? [])], [...TINY_PNG]);
  });
});

Deno.test("exportSession writes a real PDF and chooses a suffixed name instead of overwriting", async () => {
  await withTempDirs(async ({ exportDir }) => {
    const concept = fixtureConceptWithoutPhoto();
    await createTimestampCollisions(exportDir, concept);
    const result = await exportSession(concept);
    const written = await Deno.readFile(result.path);
    const { envelope } = await loadCvPdf(written);

    assert(
      fileNameOf(result.path).endsWith("-2.pdf"),
      "geen uniek suffix gebruikt",
    );
    assertEquals(result.pageCount, 1);
    assertEquals(envelope.concept, concept);
  });
});

Deno.test("finishSession writes the export and then removes the draft and photo", async () => {
  await withTempDirs(async () => {
    const concept = fixtureConcept();
    await Deno.writeFile(photoPath(FIXTURE_PHOTO_FILE), TINY_PNG);
    await saveConcept(concept);

    const result = await finishSession(concept);
    const written = await Deno.readFile(result.path);
    const { envelope } = await loadCvPdf(written);

    assertEquals(envelope.concept.answers[QID.name], concept.answers[QID.name]);
    assertEquals(await loadConcept(), null);
    assertEquals(await loadPhoto(FIXTURE_PHOTO_FILE), null);
  });
});
