import {
  clickElement,
  createApiStub,
  createDocument,
  createGlobals,
  flushMicrotasks,
  loadBaseUi,
  loadUiScript,
  must,
  typeValue,
} from "./char-ui-fixtures.ts";
import { assert, assertEquals } from "./assert.ts";

function editorQuestions() {
  return {
    schemaVersion: 1,
    id: "nl-standaard",
    version: 3,
    title: "CV-Maker standaardvragen",
    steps: [
      {
        id: "basis",
        title: "Basisgegevens",
        questions: [
          {
            qid: "basics.name",
            type: "text",
            label: "Naam",
            map: "basics.name",
          },
        ],
      },
      { id: "foto", title: "Foto", questions: [] },
    ],
  };
}

const loaded = editorQuestions();
const api = createApiStub({
  loadState: () => ({ questions: loaded, concept: null }),
  saveQuestions: () => null,
});

const doc = createDocument();
const globals = createGlobals(api);
await loadBaseUi(globals, doc);
await loadUiScript(globals, doc, "editor.js");
await loadUiScript(globals, doc, "beheer.js");
await flushMicrotasks();

const app = () => must(doc.getElementById("app"), "app");

const toolbarLink = () => {
  const link = must(app().querySelector('a[href="/"]'), "wizardlink");
  return link;
};

const labelInput = () => {
  const input = must(
    app().querySelector(".editor-question .editor-grid input"),
    "labelinvoer",
  );
  return input;
};

Deno.test("editor boot: renders one details block per step with dutch summary and question count", () => {
  const steps = [...app().querySelectorAll(".editor-step")];
  assertEquals(steps.length, 2);
  assertEquals(steps[0].getAttribute("open"), "");
  assert(steps[0].textContent.includes("Stap 1: Basisgegevens"));
  assert(steps[0].textContent.includes("1 vragen"));
  assert(steps[1].textContent.includes("0 vragen"));
});

Deno.test("editor navigation: the wizard link is a plain anchor to slash and its click is not intercepted", () => {
  const link = toolbarLink();
  assertEquals(link.getAttribute("href"), "/");
  const event = new Event("click", { bubbles: true, cancelable: true });
  link.dispatchEvent(event);
  assertEquals(event.defaultPrevented, false);
});

Deno.test("editor navigation: current behaviour - typing in a question label mutates only memory, no autosave and no re-render", () => {
  api.calls.length = 0;
  const input = labelInput();
  typeValue(input, "Volledige naam");
  assertEquals(loaded.steps[0].questions[0].label, "Volledige naam");
  assertEquals(api.calls.filter((call) => call.name === "saveQuestions"), []);
  const summary = must(
    app().querySelector(".editor-question-head strong"),
    "samenvatting",
  );
  assertEquals(summary.textContent, "Naam");
});

Deno.test("editor save: Opslaan increments the version, stamps updatedAt and writes all questions once", async () => {
  api.calls.length = 0;
  const saveButton = must(
    [...app().querySelectorAll(".editor-toolbar button")].find((button) =>
      button.textContent.includes("Opslaan")
    ),
    "opslaanknop",
  );
  clickElement(saveButton);
  await flushMicrotasks();
  const writes = api.calls.filter((call) => call.name === "saveQuestions");
  assertEquals(writes.length, 1);
  assert(writes[0].payload === loaded);
  assertEquals(loaded.version, 4);
  assert(typeof (loaded as Record<string, unknown>).updatedAt === "string");
});

Deno.test("editor navigation: current behaviour - unsaved edits live only in the in-memory object", () => {
  api.calls.length = 0;
  const input = labelInput();
  typeValue(input, "Alleen in geheugen");
  assertEquals(loaded.steps[0].questions[0].label, "Alleen in geheugen");
  const stored = api.calls.filter((call) => call.name === "saveQuestions");
  assertEquals(stored.length, 0);
  assertEquals(toolbarLink().getAttribute("href"), "/");
});

Deno.test("editor toolbar: exposes a file input for json import, hidden from the tab order", () => {
  const input = must(app().querySelector("#import-bestand"), "importinvoer");
  assertEquals(input.getAttribute("type"), "file");
  assertEquals(input.getAttribute("accept"), "application/json,.json");
  assertEquals(input.getAttribute("tabindex"), "-1");
  assertEquals(input.getAttribute("aria-hidden"), "true");
});
