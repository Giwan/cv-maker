import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { PAGE, PREACT_PAGES } from "../src/constants/menu.ts";
import { EDITOR_COPY } from "../src/constants/editor.ts";
import type { QuestionSet } from "../src/types/questions.ts";
import type { ImportSummary } from "../src/types/session.ts";
import type { QuestionEditorPort } from "../src/types/ui/editor.ts";
import { EditorApp } from "../src/ui-preact/editor-app.tsx";

function questionsFixture(): QuestionSet {
  return {
    schemaVersion: 1,
    id: "nl-standaard",
    version: 3,
    title: "CV-Maker standaardvragen",
    locale: "nl-NL",
    updatedAt: "2026-01-01T00:00:00.000Z",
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

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function buttons(root: Element): Element[] {
  return [...root.querySelectorAll("button")] as Element[];
}

function buttonWithText(root: Element, text: string): Element {
  const found = buttons(root).find((button) =>
    button.textContent.trim() === text
  );
  return must(found ?? null, `knop '${text}'`);
}

function portFixture() {
  const calls = { saves: [] as QuestionSet[], exports: 0, imports: 0 };
  const questions = questionsFixture();
  const port: QuestionEditorPort = {
    loadQuestions: () => Promise.resolve(questions),
    saveQuestions: (next) => {
      calls.saves.push(next);
      return Promise.resolve();
    },
    exportQuestions: () => {
      calls.exports += 1;
      return Promise.resolve({ path: "/tmp/vragen.json" });
    },
    importQuestions: () => {
      calls.imports += 1;
      const imported = questionsFixture();
      imported.title = "Geïmporteerde vragen";
      const summary: ImportSummary = {
        questions: imported,
        added: ["nieuwe-vraag"],
        removed: [],
        changed: [],
      };
      return Promise.resolve(summary);
    },
  };
  return { port, calls, questions };
}

async function renderEditor() {
  const fixture = portFixture();
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(EditorApp as never, { port: fixture.port }) as never,
  );
  await flushEffects();
  await flushEffects();
  return { root, ...fixture };
}

Deno.test("preact editor: boot renders the steps, metadata, toolbar and wizard link", async () => {
  const { root } = await renderEditor();
  const steps = [...root.querySelectorAll(".editor-step")];
  assertEquals(steps.length, 2);
  assertIncludes(root.textContent, "Verzameling");
  assertIncludes(root.textContent, "versie 3");
  assertIncludes(steps[0].textContent, "Stap 1: Basisgegevens");
  assertIncludes(steps[0].textContent, "1 vragen");
  assertEquals(
    must(root.querySelector('a[href="/"]'), "wizardlink").textContent,
    EDITOR_COPY.wizard,
  );
  const input = must(root.querySelector("#import-bestand"), "importinvoer");
  assertEquals(input.getAttribute("accept"), "application/json,.json");
  assertEquals(input.getAttribute("tabindex"), "-1");
});

Deno.test("preact editor: typing a label updates the draft and visible summary without saving", async () => {
  const { root, calls } = await renderEditor();
  const input = must(
    root.querySelector(".editor-question .editor-grid input"),
    "labelinvoer",
  );
  await typeIn(input, "Volledige naam");
  assertEquals(inputValue(input), "Volledige naam");
  assertIncludes(
    must(root.querySelector(".editor-question-head strong"), "samenvatting")
      .textContent,
    "Volledige naam",
  );
  assertEquals(calls.saves.length, 0);
});

Deno.test("preact editor: save increments the version, stamps updatedAt and writes once", async () => {
  const { root, calls } = await renderEditor();
  await clickIn(buttonWithText(root, EDITOR_COPY.save));
  assertEquals(calls.saves.length, 1);
  assertEquals(calls.saves[0].version, 4);
  assert(typeof calls.saves[0].updatedAt === "string");
  assertIncludes(root.textContent, EDITOR_COPY.saved);
});

Deno.test("preact editor: export and import use the editor port and report honest outcomes", async () => {
  const { root, calls } = await renderEditor();
  await clickIn(buttonWithText(root, EDITOR_COPY.export));
  assertEquals(calls.exports, 1);
  assertIncludes(root.textContent, "/tmp/vragen.json");

  const input = must(root.querySelector("#import-bestand"), "importinvoer");
  (input as unknown as { files: unknown[] }).files = [{
    text: () => Promise.resolve("{}"),
  }];
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
  assertEquals(calls.imports, 1);
  assertIncludes(root.textContent, "Geïmporteerd (1 nieuw)");
});

Deno.test("preact editor: adding a step and a question edits the draft structurally", async () => {
  const { root } = await renderEditor();
  await clickIn(buttonWithText(root, EDITOR_COPY.addStep));
  assertEquals(root.querySelectorAll(".editor-step").length, 3);
  await clickIn(buttonWithText(root, EDITOR_COPY.addQuestion));
  const editorQuestions = [...root.querySelectorAll(".editor-question")];
  assertEquals(editorQuestions.length, 2);
  const input = must(
    editorQuestions[1].querySelector(".editor-grid input"),
    "nieuwe vraaginvoer",
  );
  assertEquals(inputValue(input), "");
});

Deno.test("preact editor: changing a question to a group reveals recursive child editing", async () => {
  const { root } = await renderEditor();
  const select = must(
    root.querySelector(".editor-question .editor-grid select"),
    "typekeuze",
  );
  (select as unknown as { value: string }).value = "group";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
  assertIncludes(root.textContent, "Vragen in deze groep:");
  await clickIn(buttonWithText(root, EDITOR_COPY.addChildQuestion));
  assertEquals(
    root.querySelectorAll(".editor-children .editor-question").length,
    1,
  );
});

Deno.test("preact editor: without desktop bindings the browser sees an honest unavailable state", async () => {
  const doc = createPreactDocument();
  const root = renderInto(doc, h(EditorApp as never, { port: null }) as never);
  await flushEffects();
  assertIncludes(root.textContent, EDITOR_COPY.unavailableTitle);
  assertIncludes(root.textContent, EDITOR_COPY.unavailableBody);
});

Deno.test("preact editor route: /beheer belongs to the Preact bundle pages", () => {
  assert((PREACT_PAGES as readonly string[]).includes(PAGE.beheer));
});
