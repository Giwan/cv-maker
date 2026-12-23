import { assert, assertEquals } from "./assert.ts";
import {
  FIXTURE_PHOTO_FILE,
  fixtureConcept,
  fixtureConceptWithoutPhoto,
  fixtureResume,
  pngPhoto,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import { MIME_PNG } from "../src/constants/media.ts";
import { TEMPLATE_ID } from "../src/constants/templates.ts";
import { QID } from "../src/constants/qids.ts";
import { importCvPdf } from "../src/cv-import.ts";
import { isString } from "../src/guards.ts";
import { renderPdf } from "../src/pdf.ts";
import { extractPhoto, loadCvPdf } from "../src/pdf/data.ts";
import { loadPhoto } from "../src/store/photos.ts";

function answersWithoutPhoto(
  answers: Record<string, unknown>,
): Record<string, unknown> {
  const copy = { ...answers };
  delete copy[QID.photo];
  return copy;
}

function assertUpdatedBetween(
  value: unknown,
  before: number,
  after: number,
): void {
  if (!isString(value)) throw new Error("updatedAt is geen tekst");
  const timestamp = Date.parse(value);
  assert(!Number.isNaN(timestamp), "updatedAt is geen ISO-datetime");
  assert(timestamp >= before, "updatedAt ligt voor de import");
  assert(timestamp <= after, "updatedAt ligt na de import");
}

Deno.test("roundtrip preserves every synthetic answer including nested groups and heden", async () => {
  await withTempDirs(async () => {
    const source = fixtureConcept();
    const photo = pngPhoto();
    const before = Date.now();
    const rendered = await renderPdf({
      resume: fixtureResume(source),
      photo,
      concept: source,
    });
    const loaded = await loadCvPdf(rendered.bytes);

    assertEquals(loaded.envelope.concept, source);
    assertEquals(extractPhoto(loaded.doc)?.mime, MIME_PNG);

    const imported = await importCvPdf(rendered.bytes);
    const after = Date.now();
    assertEquals(
      answersWithoutPhoto(imported.concept.answers),
      answersWithoutPhoto(source.answers),
    );
    assertEquals(imported.concept.questions, source.questions);
    assertEquals(imported.concept.ui, source.ui);
    assertEquals(imported.concept.schemaVersion, source.schemaVersion);
    assertEquals(imported.concept.meta.createdAt, source.meta.createdAt);
    assertEquals(imported.concept.meta.appVersion, source.meta.appVersion);
    assertUpdatedBetween(imported.concept.meta.updatedAt, before, after);

    const answer = imported.concept.answers[QID.photo] as {
      file?: unknown;
      mime?: unknown;
    };
    if (!isString(answer.file)) {
      throw new Error("de import maakte geen fotobestandsnaam");
    }
    assert(answer.file.startsWith("foto-"), "de foto krijgt een nieuwe naam");
    assert(answer.file.endsWith(".png"), "de extensie volgt het mime-type");
    assert(
      answer.file !== FIXTURE_PHOTO_FILE,
      "de oorspronkelijke bestandsnaam blijft niet behouden",
    );
    assertEquals(answer.mime, MIME_PNG);
    assertEquals([...(await loadPhoto(answer.file) ?? [])], [...photo.bytes]);
  });
});

Deno.test("roundtrip without a photo has neither a photo attachment nor a photo answer", async () => {
  const source = fixtureConceptWithoutPhoto();
  const rendered = await renderPdf({
    resume: fixtureResume(source),
    concept: source,
  });
  const loaded = await loadCvPdf(rendered.bytes);

  assertEquals(loaded.envelope.concept, source);
  assertEquals(extractPhoto(loaded.doc), null);

  const imported = await importCvPdf(rendered.bytes);
  assertEquals(imported.concept.answers[QID.photo], undefined);
});

Deno.test("import keeps a stale photo answer when the PDF has no photo attachment", async () => {
  const source = fixtureConcept();
  const rendered = await renderPdf({
    resume: fixtureResume(source),
    concept: source,
  });
  const imported = await importCvPdf(rendered.bytes);

  assertEquals(imported.concept.answers[QID.photo], source.answers[QID.photo]);
});

Deno.test("roundtrip keeps the chosen template", async () => {
  await withTempDirs(async () => {
    const base = fixtureConceptWithoutPhoto();
    const source = {
      ...base,
      ui: { ...base.ui, templateId: TEMPLATE_ID.teal },
    };
    const rendered = await renderPdf({
      resume: fixtureResume(source),
      concept: source,
      templateId: source.ui.templateId,
    });
    const imported = await importCvPdf(rendered.bytes);
    assertEquals(imported.concept.ui.templateId, TEMPLATE_ID.teal);
  });
});
