import { QID } from "../src/constants/qids.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import type { ConceptFile } from "../src/types/session.ts";
import {
  createExportServices,
  hasUnexportedAnswers,
} from "../src/ui-preact/export-freshness.ts";
import { assertEquals } from "./assert.ts";

function conceptWithAnswers(answers: Record<string, unknown>): ConceptFile {
  const createdAt = "2026-02-03T04:05:06.000Z";
  return {
    schemaVersion: SCHEMA_VERSION,
    questions: { id: "test", version: 1 },
    answers,
    ui: { lastStepId: "afronden" },
    meta: { createdAt, updatedAt: createdAt, appVersion: "test" },
  };
}

function trackedExportServices() {
  return createExportServices({
    writesBeforeReturning: true,
    exportPdf: () => Promise.resolve({ pageCount: 1, written: true }),
  });
}

Deno.test("export freshness: answer key order does not make a current export stale", async () => {
  const exportServices = trackedExportServices();
  const exported = conceptWithAnswers({
    [QID.name]: "Giwan",
    profile: { first: "een", second: "twee" },
  });
  await exportServices.port.exportPdf(exported);
  const reordered = conceptWithAnswers({
    profile: { second: "twee", first: "een" },
    [QID.name]: "Giwan",
  });

  assertEquals(exportServices.hasCurrentExportForDraft(reordered), true);
  assertEquals(hasUnexportedAnswers(reordered, exportServices), false);
});

Deno.test("export freshness: changed answers make the export stale", async () => {
  const exportServices = trackedExportServices();
  const exported = conceptWithAnswers({ [QID.name]: "Giwan" });
  await exportServices.port.exportPdf(exported);
  const changed = conceptWithAnswers({ [QID.name]: "Aangepast" });

  assertEquals(exportServices.hasCurrentExportForDraft(changed), false);
  assertEquals(hasUnexportedAnswers(changed, exportServices), true);
});

Deno.test("export freshness: answers count as unexported without an export service", () => {
  const concept = conceptWithAnswers({ [QID.name]: "Giwan" });

  assertEquals(hasUnexportedAnswers(concept, undefined), true);
});

Deno.test("export freshness: export state belongs to its own export service", async () => {
  const exportedService = trackedExportServices();
  const otherService = trackedExportServices();
  const concept = conceptWithAnswers({ [QID.name]: "Giwan" });
  await exportedService.port.exportPdf(concept);

  assertEquals(exportedService.hasCurrentExportForDraft(concept), true);
  assertEquals(otherService.hasCurrentExportForDraft(concept), false);
  assertEquals(hasUnexportedAnswers(concept, otherService), true);
});
