import { assertEquals } from "./assert.ts";
import { createBindingsQuestionEditorPort } from "../src/runtime/desktop/bindings-question-editor-port.ts";
import type { QuestionSet } from "../src/types/questions.ts";
import type { ImportSummary, LoadedState } from "../src/types/session.ts";

function questionsFixture(): QuestionSet {
  return {
    schemaVersion: 1,
    id: "test",
    version: 2,
    title: "Testvragen",
    locale: "nl-NL",
    updatedAt: "2026-01-01T00:00:00.000Z",
    steps: [],
  };
}

Deno.test("bindings question editor port: load, save, export and import use the desktop handlers", async () => {
  const questions = questionsFixture();
  const saved: QuestionSet[] = [];
  const summary: ImportSummary = {
    questions,
    added: [],
    removed: [],
    changed: [],
  };
  const port = createBindingsQuestionEditorPort({
    loadState: () =>
      Promise.resolve({ questions, concept: null } as LoadedState),
    saveQuestions: (next) => {
      saved.push(next);
      return Promise.resolve({ ok: true as const });
    },
    exportQuestions: () => Promise.resolve({ path: "/tmp/vragen.json" }),
    importQuestions: () => Promise.resolve(summary),
  });

  if (!port) throw new Error("de editorport moet beschikbaar zijn");
  assertEquals(await port.loadQuestions(), questions);
  await port.saveQuestions(questions);
  assertEquals(saved, [questions]);
  assertEquals(await port.exportQuestions(), { path: "/tmp/vragen.json" });
  assertEquals(await port.importQuestions("{}"), summary);
});

Deno.test("bindings question editor port: incomplete bindings are honestly unavailable", () => {
  assertEquals(createBindingsQuestionEditorPort({}), null);
  assertEquals(createBindingsQuestionEditorPort(null), null);
});
