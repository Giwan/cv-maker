import { assertEquals } from "./assert.ts";
import { createBindingsExportPort } from "../src/runtime/desktop/bindings-export-port.ts";
import type { ConceptFile } from "../src/types/session.ts";

function conceptFixture(): ConceptFile {
  const now = new Date("2026-02-03T04:05:06.000Z").toISOString();
  return {
    schemaVersion: 1,
    questions: { id: "test", version: 1 },
    answers: {},
    ui: { lastStepId: "contact" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
  };
}

Deno.test("bindings export port: a cancelled native export stays a neutral null", async () => {
  const port = createBindingsExportPort({
    exportSession: () => Promise.resolve(null),
  });
  if (!port) throw new Error("exportport ontbreekt");

  assertEquals(await port.exportPdf(conceptFixture()), null);
});

Deno.test("bindings export port: a written native export exposes the chosen path", async () => {
  const port = createBindingsExportPort({
    exportSession: () =>
      Promise.resolve({
        path: "/Users/example/Downloads/cv.pdf",
        pageCount: 2,
      }),
  });
  if (!port) throw new Error("exportport ontbreekt");

  assertEquals(port.writesBeforeReturning, true);
  assertEquals(await port.exportPdf(conceptFixture()), {
    pageCount: 2,
    path: "/Users/example/Downloads/cv.pdf",
    written: true,
  });
});
