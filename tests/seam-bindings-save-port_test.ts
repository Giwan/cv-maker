import { assert, assertEquals } from "./assert.ts";
import { createBindingsSavePort } from "../src/runtime/desktop/bindings-save-port.ts";
import type { ConceptFile } from "../src/types/session.ts";

function conceptFixture(): ConceptFile {
  const now = new Date("2026-02-03T04:05:06.000Z").toISOString();
  return {
    schemaVersion: 1,
    questions: { id: "test", version: 1 },
    answers: { "basics.name": "Giwan" },
    ui: { lastStepId: "contact" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
  };
}

Deno.test("bindings save port: writes the concept through the existing saveConcept binding", async () => {
  const calls: ConceptFile[] = [];
  const port = createBindingsSavePort({
    saveConcept: (concept) => {
      calls.push(concept);
      return Promise.resolve({ ok: true });
    },
  });
  assert(port);
  if (!port) throw new Error("port ontbreekt");
  await port.save(conceptFixture());
  assertEquals(calls.length, 1);
  assertEquals(calls[0].answers["basics.name"], "Giwan");
});

Deno.test("bindings save port: without the desktop binding the port is absent for another runtime adapter", () => {
  assertEquals(createBindingsSavePort(null), null);
  assertEquals(createBindingsSavePort({}), null);
});
