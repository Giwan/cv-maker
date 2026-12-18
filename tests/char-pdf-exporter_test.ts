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
  exportSessionWithSaveDialog,
  finishSessionWithSaveDialog,
  renderSession,
} from "../src/exporter.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { MIME_PNG } from "../src/constants/media.ts";
import { QID } from "../src/constants/qids.ts";
import { joinPath, photoPath } from "../src/paths.ts";
import { extractPhoto, loadCvPdf } from "../src/pdf/data.ts";
import { loadConcept, saveConcept } from "../src/store/concept.ts";
import { loadPhoto } from "../src/store/photos.ts";

async function firstPageText(
  bytes: Uint8Array,
): Promise<Map<string, { x: number; y: number }>> {
  const [stream] = await readContentStreams(bytes);
  return parseTextPositions(stream ?? "");
}

Deno.test("renderSession maps answers, renders their text and embeds the untouched concept", async () => {
  await withTempDirs(async () => {
    const concept = fixtureConceptWithoutPhoto();
    const rendered = await renderSession(concept, {
      questions: fixtureQuestions(),
      locale: DUTCH_LOCALE,
    });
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
    const rendered = await renderSession(fixtureConcept(), {
      questions: fixtureQuestions(),
    });
    const { doc } = await loadCvPdf(rendered.bytes);

    assertEquals(rendered.pageCount, 1);
    assertEquals(extractPhoto(doc), null);
  });
});

Deno.test("renderSession retrieves the referenced photo file and embeds its bytes", async () => {
  await withTempDirs(async () => {
    await Deno.writeFile(photoPath(FIXTURE_PHOTO_FILE), TINY_PNG);
    const rendered = await renderSession(fixtureConcept(), {
      questions: fixtureQuestions(),
    });
    const { doc } = await loadCvPdf(rendered.bytes);
    const photo = extractPhoto(doc);

    assertEquals(photo?.mime, MIME_PNG);
    assertEquals([...(photo?.bytes ?? [])], [...TINY_PNG]);
  });
});

Deno.test("exportSessionWithSaveDialog writes a real PDF only to the chosen target", async () => {
  await withTempDirs(async ({ exportDir }) => {
    const concept = fixtureConceptWithoutPhoto();
    const chosen = joinPath(exportDir, "bewuste-export.pdf");
    const result = await exportSessionWithSaveDialog(concept, {
      chooseTarget: () => Promise.resolve(chosen),
    });
    if (!result) throw new Error("de export is onverwacht afgebroken");
    const written = await Deno.readFile(result.path);
    const { envelope } = await loadCvPdf(written);

    assertEquals(result.path, chosen);
    assertEquals(result.pageCount, 1);
    assertEquals(envelope.concept, concept);
  });
});
Deno.test("finishSessionWithSaveDialog writes the export and then removes the draft and photo", async () => {
  await withTempDirs(async ({ exportDir }) => {
    const concept = fixtureConcept();
    await Deno.writeFile(photoPath(FIXTURE_PHOTO_FILE), TINY_PNG);
    await saveConcept(concept);

    const chosen = joinPath(exportDir, "afgeronde-export.pdf");
    const result = await finishSessionWithSaveDialog(concept, {
      chooseTarget: () => Promise.resolve(chosen),
    });
    if (!result) throw new Error("de export is onverwacht afgebroken");
    const written = await Deno.readFile(result.path);
    const { envelope } = await loadCvPdf(written);

    assertEquals(envelope.concept.answers[QID.name], concept.answers[QID.name]);
    assertEquals(await loadConcept(), null);
    assertEquals(await loadPhoto(FIXTURE_PHOTO_FILE), null);
  });
});
