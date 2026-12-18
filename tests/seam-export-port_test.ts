import { assert, assertEquals } from "./assert.ts";
import {
  fixtureConceptWithoutPhoto,
  resolvedFixtureQuestions,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import { exportConceptPdf } from "../src/application/export-concept-pdf.ts";
import { DEFAULT_LOCALE } from "../src/constants/locale.ts";
import { timestamp } from "../src/naming.ts";
import { joinPath } from "../src/paths.ts";
import { createDesktopPdfExportPort } from "../src/runtime/desktop/pdf-export.ts";
import type { Clock } from "../src/types/clock.ts";
import type {
  PdfExportInput,
  PdfExportPort,
  PdfWriter,
} from "../src/types/storage.ts";

const FIXED_MOMENT = new Date("2026-02-03T04:05:06.000Z");

const fixedClock: Clock = {
  now: () => new Date(FIXED_MOMENT.getTime()),
};

function memoryExportPort(
  destination: { fileName: string; path?: string } | null,
) {
  const requests: PdfExportInput[] = [];
  const port: PdfExportPort = {
    exportPdf: (input) => {
      requests.push(input);
      return Promise.resolve(destination);
    },
  };
  return { port, requests };
}

Deno.test("exportConceptPdf passes bytes, page count and a suggested base name through the export port", async () => {
  const memory = memoryExportPort({ fileName: "memory.pdf" });
  const result = await exportConceptPdf({
    concept: fixtureConceptWithoutPhoto(),
    questions: resolvedFixtureQuestions(),
    locale: DEFAULT_LOCALE,
    destination: memory.port,
    clock: fixedClock,
  });

  assertEquals(memory.requests.length, 1);
  assertEquals(memory.requests[0].suggestedBaseName, "CV - Ada Example");
  assertEquals(memory.requests[0].pageCount, 1);
  assert(memory.requests[0].bytes.byteLength > 0);
  assertEquals(result, { fileName: "memory.pdf", pageCount: 1 });
});

Deno.test("exportConceptPdf maps a missing destination to a cancelled export", async () => {
  const memory = memoryExportPort(null);
  const result = await exportConceptPdf({
    concept: fixtureConceptWithoutPhoto(),
    questions: resolvedFixtureQuestions(),
    locale: DEFAULT_LOCALE,
    destination: memory.port,
    clock: fixedClock,
  });

  assertEquals(result, null);
});

Deno.test("desktop export port plans the timestamped path and writes through the byte writer", async () => {
  await withTempDirs(async ({ exportDir }) => {
    const writes: Array<{ path: string; bytes: Uint8Array }> = [];
    const writer: PdfWriter = {
      write: (path, bytes) => {
        writes.push({ path, bytes });
        return Promise.resolve();
      },
    };
    const expectedPath = joinPath(exportDir, "gekozen-bestand.pdf");
    const suggestions: string[] = [];
    const port = createDesktopPdfExportPort(
      fixedClock,
      writer,
      (suggestedFileName) => {
        suggestions.push(suggestedFileName);
        return Promise.resolve(expectedPath);
      },
    );
    const bytes = new Uint8Array([1, 2, 3]);
    const result = await port.exportPdf({
      suggestedBaseName: "CV - Ada Example",
      bytes,
      pageCount: 1,
    });

    assertEquals(result, {
      fileName: "gekozen-bestand.pdf",
      path: expectedPath,
    });
    assertEquals(suggestions, [
      `CV - Ada Example - ${timestamp(FIXED_MOMENT)}.pdf`,
    ]);
    assertEquals(writes.length, 1);
    assertEquals(writes[0].path, expectedPath);
    assertEquals([...writes[0].bytes], [...bytes]);
  });
});

Deno.test("desktop export port: a cancelled target choice writes nothing and returns null", async () => {
  await withTempDirs(async () => {
    const writes: Array<{ path: string; bytes: Uint8Array }> = [];
    const writer: PdfWriter = {
      write: (path, bytes) => {
        writes.push({ path, bytes });
        return Promise.resolve();
      },
    };
    const port = createDesktopPdfExportPort(
      fixedClock,
      writer,
      () => Promise.resolve(null),
    );

    const result = await port.exportPdf({
      suggestedBaseName: "CV - Ada Example",
      bytes: new Uint8Array([1]),
      pageCount: 1,
    });

    assertEquals(result, null);
    assertEquals(writes, []);
  });
});

Deno.test("desktop export port: a chosen native target is written exactly without a hidden suffix", async () => {
  await withTempDirs(async ({ exportDir }) => {
    const chosen = joinPath(exportDir, "bewuste-keuze.pdf");
    const writes: Array<{ path: string; bytes: Uint8Array }> = [];
    const writer: PdfWriter = {
      write: (path, bytes) => {
        writes.push({ path, bytes });
        return Promise.resolve();
      },
    };
    const port = createDesktopPdfExportPort(
      fixedClock,
      writer,
      () => Promise.resolve(chosen),
    );

    const result = await port.exportPdf({
      suggestedBaseName: "CV - Ada Example",
      bytes: new Uint8Array([1, 2, 3]),
      pageCount: 1,
    });

    assertEquals(result, { fileName: "bewuste-keuze.pdf", path: chosen });
    assertEquals(writes.length, 1);
    assertEquals(writes[0].path, chosen);
  });
});
