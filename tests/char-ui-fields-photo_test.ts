import type { Element } from "deno-dom";
import {
  asInput,
  clickElement,
  createApiStub,
  createDocument,
  createFieldProbe,
  createGlobals,
  flushMicrotasks,
  loadBaseUi,
  loadFields,
  makeQuestion,
  must,
} from "./char-ui-fixtures.ts";
import { assert, assertEquals } from "./assert.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { PHOTO_MIME_TYPES } from "../src/constants/media.ts";

const doc = createDocument();
const globals = createGlobals(createApiStub());
await loadBaseUi(globals, doc);
await loadFields(globals, doc);

interface PhotoDeps {
  apiCalls: { name: string; payload: unknown }[];
  photoUrl: string | null;
  revoked: number;
  toasts: string[];
  apiHandler: (name: string, payload: unknown) => Promise<unknown>;
}

function photoDeps(overrides: Partial<PhotoDeps> = {}): PhotoDeps {
  return {
    apiCalls: [],
    photoUrl: null,
    revoked: 0,
    toasts: [],
    apiHandler: () => Promise.resolve(null),
    ...overrides,
  };
}

function buildPhoto(value: unknown, deps: PhotoDeps = photoDeps()) {
  const api = (name: string, payload: unknown) => {
    deps.apiCalls.push({ name, payload });
    return deps.apiHandler(name, payload);
  };
  const probe = createFieldProbe(globals, {
    api,
    getPhotoUrl: () => deps.photoUrl,
    setPhotoUrl: (url: string | null) => {
      deps.photoUrl = url;
    },
    revokePhoto: () => {
      deps.revoked += 1;
      deps.photoUrl = null;
    },
    photoUrlFor: (file: string) => Promise.resolve(`blob:${file}`),
    toast: (message: string) => deps.toasts.push(message),
  });
  const question = makeQuestion(QUESTION_TYPE.photo);
  return { probe, question, deps, body: probe.renderInput(question, value) };
}

function fakeFile(bytes: number[] = [1, 2, 3], type = "image/png") {
  return {
    type,
    size: bytes.length,
    arrayBuffer: () => Promise.resolve(new Uint8Array(bytes).buffer),
  };
}

const chooseFile = async (body: Element, file: unknown) => {
  const input = must(body.querySelector('input[type="file"]'), "foto-invoer");
  asInput(input).files = [file];
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flushMicrotasks();
};

Deno.test("photo field: empty state shows the icon, only a choose button and a hidden file input", () => {
  const { body } = buildPhoto(null);
  assertEquals(body.getAttribute("class"), "photo");
  assertEquals(body.getAttribute("role"), "group");
  assertEquals(body.querySelector(".photo-preview img"), null);
  assert(body.querySelector(".photo-preview svg"));
  const input = must(body.querySelector('input[type="file"]'), "foto-invoer");
  assertEquals(input.getAttribute("accept"), PHOTO_MIME_TYPES.join(","));
  assertEquals(input.getAttribute("tabindex"), "-1");
  assertEquals(input.getAttribute("aria-hidden"), "true");
  assertEquals(input.getAttribute("class"), "visually-hidden");
  const buttons = [...body.querySelectorAll(".photo-actions button")];
  assertEquals(buttons.length, 1);
  assert(buttons[0].textContent.includes("Foto kiezen"));
});

Deno.test("photo field: question accept overrides the default mime list", () => {
  const probe = createFieldProbe(globals, { api: () => Promise.resolve(null) });
  const question = makeQuestion(QUESTION_TYPE.photo, { accept: ["image/gif"] });
  const body = probe.renderInput(question, null);
  assertEquals(
    body.querySelector('input[type="file"]')?.getAttribute("accept"),
    "image/gif",
  );
});

Deno.test("photo field: existing photo renders the blob url image and a remove button", () => {
  const deps = photoDeps({ photoUrl: "blob:foto-1" });
  const { body } = buildPhoto({ file: "foto-1.png", mime: "image/png" }, deps);
  const img = must(body.querySelector(".photo-preview img"), "voorbeeld");
  assertEquals(img.getAttribute("src"), "blob:foto-1");
  assertEquals(img.getAttribute("alt"), "Gekozen foto");
  const buttons = [...body.querySelectorAll(".photo-actions button")];
  assertEquals(buttons.length, 2);
  assert(buttons[1].textContent.includes("Verwijderen"));
});

Deno.test("photo field: choosing a file saves bytes, stores file and mime, saves and re-renders", async () => {
  const deps = photoDeps({
    apiHandler: (name) =>
      name === "savePhoto"
        ? Promise.resolve({ file: "foto-9.png", mime: "image/png" })
        : Promise.resolve(null),
  });
  const { body, probe } = buildPhoto(null, deps);
  await chooseFile(body, fakeFile());
  const save = must(
    deps.apiCalls.find((call) => call.name === "savePhoto"),
    "savePhoto-aanroep",
  );
  const payload = save.payload as { bytes: Uint8Array; mime: string };
  assertEquals([...payload.bytes], [1, 2, 3]);
  assertEquals(payload.mime, "image/png");
  assertEquals(probe.sets, [{ file: "foto-9.png", mime: "image/png" }]);
  assertEquals(probe.saves, 1);
  assertEquals(probe.renders, 1);
  assertEquals(deps.photoUrl, "blob:foto-9.png");
  assertEquals(deps.revoked, 1);
});

Deno.test("photo field: replacing a photo deletes the previous file after saving", async () => {
  const deps = photoDeps({
    apiHandler: (name) =>
      name === "savePhoto"
        ? Promise.resolve({ file: "nieuw.png", mime: "image/png" })
        : Promise.resolve(null),
  });
  const { body } = buildPhoto({ file: "oud.png", mime: "image/png" }, deps);
  await chooseFile(body, fakeFile());
  const removal = deps.apiCalls.find((call) => call.name === "deletePhoto");
  assertEquals(removal?.payload, "oud.png");
  const order = deps.apiCalls.map((call) => call.name);
  assert(order.indexOf("savePhoto") < order.indexOf("deletePhoto"));
});

Deno.test("photo field: choosing without a file does nothing", async () => {
  const deps = photoDeps();
  const { body, probe } = buildPhoto(null, deps);
  const input = must(body.querySelector('input[type="file"]'), "foto-invoer");
  asInput(input).files = [];
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flushMicrotasks();
  assertEquals(deps.apiCalls, []);
  assertEquals(probe.sets, []);
});

Deno.test("photo field: current behaviour - save failure toasts an error and keeps the old value", async () => {
  const deps = photoDeps({
    apiHandler: () => Promise.reject(new Error("schijf vol")),
  });
  const { body, probe } = buildPhoto(null, deps);
  await chooseFile(body, fakeFile());
  assertEquals(probe.sets, []);
  assertEquals(deps.toasts, ["Foto opslaan mislukt: schijf vol"]);
});

Deno.test("photo field: remove click deletes the file, clears the answer, saves and re-renders", async () => {
  const deps = photoDeps({ photoUrl: "blob:oud" });
  const { body, probe } = buildPhoto(
    { file: "oud.png", mime: "image/png" },
    deps,
  );
  const remove = must(
    [...body.querySelectorAll(".photo-actions button")][1],
    "verwijderknop",
  );
  clickElement(remove);
  await flushMicrotasks();
  assertEquals(probe.sets, [null]);
  assertEquals(deps.apiCalls.map((call) => call.name), ["deletePhoto"]);
  assertEquals(deps.apiCalls[0].payload, "oud.png");
  assertEquals(probe.saves, 1);
  assertEquals(probe.renders, 1);
  assertEquals(deps.revoked, 1);
});

Deno.test("photo field: current behaviour - delete failure during remove is swallowed", async () => {
  const deps = photoDeps({
    apiHandler: () => Promise.reject(new Error("weg is weg")),
  });
  const { body, probe } = buildPhoto(
    { file: "oud.png", mime: "image/png" },
    deps,
  );
  const remove = must(
    [...body.querySelectorAll(".photo-actions button")][1],
    "verwijderknop",
  );
  clickElement(remove);
  await flushMicrotasks();
  assertEquals(probe.sets, [null]);
  assertEquals(deps.toasts, []);
});
