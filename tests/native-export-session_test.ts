import { assert, assertEquals } from "./assert.ts";
import {
  fixtureConceptWithoutPhoto,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import {
  exportSessionWithSaveDialog,
  finishSessionWithSaveDialog,
} from "../src/exporter.ts";
import { timestamp } from "../src/naming.ts";
import { joinPath } from "../src/paths.ts";
import { conceptStore } from "../src/store/concept.ts";
import type { Clock } from "../src/types/clock.ts";
import type { PdfWriter } from "../src/types/storage.ts";

const fixedClock: Clock = {
  now: () => new Date("2026-02-03T04:05:06.000Z"),
};

function memoryWriter() {
  const writes: Array<{ path: string; bytes: Uint8Array }> = [];
  const writer: PdfWriter = {
    write: (path, bytes) => {
      writes.push({ path, bytes });
      return Promise.resolve();
    },
  };
  return { writer, writes };
}

Deno.test("exportSessionWithSaveDialog writes only to the consciously chosen target", async () => {
  await withTempDirs(async ({ exportDir }) => {
    const chosen = joinPath(exportDir, "gekozen-cv.pdf");
    const memory = memoryWriter();
    const requests: string[] = [];

    const result = await exportSessionWithSaveDialog(
      fixtureConceptWithoutPhoto(),
      {
        clock: fixedClock,
        writer: memory.writer,
        chooseTarget: (suggestedFileName) => {
          requests.push(suggestedFileName);
          return Promise.resolve(chosen);
        },
      },
    );

    assertEquals(result, { path: chosen, pageCount: 1 });
    assertEquals(memory.writes.length, 1);
    assertEquals(memory.writes[0].path, chosen);
    assertEquals(requests, [
      `CV - Ada Example - ${
        timestamp(new Date("2026-02-03T04:05:06.000Z"))
      }.pdf`,
    ]);
  });
});

Deno.test("exportSessionWithSaveDialog maps cancellation to null without writing", async () => {
  await withTempDirs(async () => {
    const memory = memoryWriter();

    const result = await exportSessionWithSaveDialog(
      fixtureConceptWithoutPhoto(),
      {
        clock: fixedClock,
        writer: memory.writer,
        chooseTarget: () => Promise.resolve(null),
      },
    );

    assertEquals(result, null);
    assertEquals(memory.writes, []);
  });
});

Deno.test("finishSessionWithSaveDialog keeps the draft when the save dialog is cancelled", async () => {
  await withTempDirs(async () => {
    const concept = fixtureConceptWithoutPhoto();
    await conceptStore.save(concept);
    const memory = memoryWriter();

    const result = await finishSessionWithSaveDialog(concept, {
      clock: fixedClock,
      writer: memory.writer,
      chooseTarget: () => Promise.resolve(null),
    });

    assertEquals(result, null);
    assertEquals(memory.writes, []);
    assertEquals(await conceptStore.load(), concept);
  });
});

Deno.test("finishSessionWithSaveDialog clears the draft only after a successful chosen write", async () => {
  await withTempDirs(async ({ exportDir }) => {
    const concept = fixtureConceptWithoutPhoto();
    const chosen = joinPath(exportDir, "afgeronde-cv.pdf");
    await conceptStore.save(concept);
    const memory = memoryWriter();

    const result = await finishSessionWithSaveDialog(concept, {
      clock: fixedClock,
      writer: memory.writer,
      chooseTarget: () => Promise.resolve(chosen),
    });

    assert(result !== null);
    assertEquals(result?.path, chosen);
    assertEquals(memory.writes.length, 1);
    assertEquals(await conceptStore.load(), null);
  });
});
