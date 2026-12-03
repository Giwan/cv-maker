import { assert, assertEquals } from "./assert.ts";
import { createBindingsPhotoPort } from "../src/runtime/desktop/bindings-photo-port.ts";
import { createBindingsRenderPort } from "../src/runtime/desktop/bindings-render-port.ts";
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

Deno.test("bindings photo port: save, remove and read flow through the existing bindings", async () => {
  const calls: { name: string; payload: unknown }[] = [];
  const port = createBindingsPhotoPort({
    savePhoto: (input) => {
      calls.push({ name: "savePhoto", payload: input });
      return Promise.resolve({ file: "foto-1.png", mime: input.mime });
    },
    deletePhoto: (file) => {
      calls.push({ name: "deletePhoto", payload: file });
      return Promise.resolve({ ok: true as const });
    },
    loadPhoto: (file) => {
      calls.push({ name: "loadPhoto", payload: file });
      return Promise.resolve(new Uint8Array([1, 2, 3]));
    },
  });
  assert(port);
  if (!port) throw new Error("port ontbreekt");
  const saved = await port.save({
    bytes: new Uint8Array([1]),
    mime: "image/png",
  });
  assertEquals(saved.file, "foto-1.png");
  await port.remove("foto-1.png");
  const bytes = await port.read("foto-1.png");
  assertEquals([...(bytes ?? [])], [1, 2, 3]);
  assertEquals(calls.map((call) => call.name), [
    "savePhoto",
    "deletePhoto",
    "loadPhoto",
  ]);
});

Deno.test("bindings photo port: incomplete bindings yield no port for another runtime adapter", () => {
  assertEquals(createBindingsPhotoPort(null), null);
  assertEquals(createBindingsPhotoPort({}), null);
  const saveOnly = createBindingsPhotoPort({
    savePhoto: () => Promise.resolve({ file: "f.png", mime: "image/png" }),
  });
  assertEquals(saveOnly, null);
});

Deno.test("bindings render port: renders the concept through the existing renderPdf binding", async () => {
  const seen: ConceptFile[] = [];
  const port = createBindingsRenderPort({
    renderPdf: (concept) => {
      seen.push(concept);
      return Promise.resolve({
        bytes: new Uint8Array([37, 80, 68, 70]),
        pageCount: 1,
      });
    },
  });
  assert(port);
  if (!port) throw new Error("port ontbreekt");
  const result = await port.render(conceptFixture());
  assertEquals(seen.length, 1);
  assertEquals(result.pageCount, 1);
});

Deno.test("bindings render port: without the desktop binding the port is absent", () => {
  assertEquals(createBindingsRenderPort(null), null);
  assertEquals(createBindingsRenderPort({}), null);
});
