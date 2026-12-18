import { assert, assertEquals } from "./assert.ts";
import {
  fixtureConcept,
  fixtureConceptWithoutPhoto,
  TINY_PNG,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import { exportSessionWithSaveDialog } from "../src/exporter.ts";
import { MIME_PNG } from "../src/constants/media.ts";
import { timestamp } from "../src/naming.ts";
import { joinPath, photoPath } from "../src/paths.ts";
import { conceptStore } from "../src/store/concept.ts";
import { savePhoto } from "../src/store/photos.ts";
import type { Clock } from "../src/types/clock.ts";
import type { PdfWriter } from "../src/types/storage.ts";

const FIXED_MOMENT = new Date("2026-02-03T04:05:06.000Z");

const fixedClock: Clock = {
  now: () => new Date(FIXED_MOMENT.getTime()),
};

Deno.test("savePhoto uses the injected clock for the photo file name", async () => {
  await withTempDirs(async () => {
    const saved = await savePhoto(TINY_PNG, MIME_PNG, fixedClock);

    assert(saved.file.startsWith(`foto-${FIXED_MOMENT.getTime()}-`));
    assert(saved.file.endsWith(".png"));
    assertEquals([...await Deno.readFile(photoPath(saved.file))], [
      ...TINY_PNG,
    ]);
  });
});

Deno.test("savePhoto never collides for two saves in the same millisecond", async () => {
  await withTempDirs(async () => {
    const first = await savePhoto(TINY_PNG, MIME_PNG, fixedClock);
    const second = await savePhoto(TINY_PNG, MIME_PNG, fixedClock);

    assert(first.file !== second.file);
  });
});

Deno.test("conceptStore implements the narrow concept port against desktop storage", async () => {
  await withTempDirs(async () => {
    const concept = fixtureConcept();

    assertEquals(await conceptStore.load(), null);
    await conceptStore.save(concept);
    assertEquals(await conceptStore.load(), concept);
    await conceptStore.clear();
    assertEquals(await conceptStore.load(), null);
  });
});

Deno.test("exportSessionWithSaveDialog writes through the PdfWriter port and uses the injected export clock", async () => {
  await withTempDirs(async ({ exportDir }) => {
    const writes: Array<{ path: string; bytes: Uint8Array }> = [];
    const writer: PdfWriter = {
      write: (path, bytes) => {
        writes.push({ path, bytes });
        return Promise.resolve();
      },
    };
    const concept = fixtureConceptWithoutPhoto();
    const expectedPath = joinPath(
      exportDir,
      `CV - Ada Example - ${timestamp(FIXED_MOMENT)}.pdf`,
    );
    const result = await exportSessionWithSaveDialog(concept, {
      clock: fixedClock,
      writer,
      chooseTarget: () => Promise.resolve(expectedPath),
    });
    if (!result) throw new Error("de export is onverwacht afgebroken");

    assertEquals(result.path, expectedPath);
    assertEquals(writes.length, 1);
    assertEquals(writes[0].path, expectedPath);
    assert(writes[0].bytes.byteLength > 0);
  });
});
