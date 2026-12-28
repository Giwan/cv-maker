import type { Element } from "deno-dom";
import { h } from "preact";
import { assertNoAxeViolations } from "./axe-check.ts";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import { isString } from "../src/guards.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  focusedInHarness,
  focusIn,
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { PAGE, PREACT_PAGES } from "../src/constants/menu.ts";
import { BRITISH_ENGLISH_LOCALE } from "../src/constants/locale.ts";
import { EDITOR_IMPORT_INPUT_ID } from "../src/constants/editor.ts";
import { WEBKIT_TABINDEX } from "../src/constants/fields.ts";
import { UI_CLASS } from "../src/constants/ui.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { stringsFor } from "../src/locales.ts";
import { UiLocaleContext } from "../src/ui-preact/locale-context.ts";
import type { QuestionSet } from "../src/types/questions.ts";
import type { Locale } from "../src/types/locale.ts";
import type { UiLocale } from "../src/types/ui/locale.ts";
import type { ImportSummary } from "../src/types/session.ts";
import type { QuestionEditorPort } from "../src/types/ui/editor.ts";
import { EditorApp } from "../src/ui-preact/editor-app.tsx";

const EDITOR_COPY = UI_NL_NL.editor;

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

function dialog(root: Element): Element {
  return must(root.querySelector(".dialog"), "bevestigingsdialoog");
}

function stubNativeConfirm() {
  const target = globalThis as unknown as {
    confirm?: (message: string) => boolean;
  };
  const original = target.confirm;
  const calls: string[] = [];
  target.confirm = (message: string) => {
    calls.push(message);
    return false;
  };
  return {
    calls,
    restore: () => {
      target.confirm = original;
    },
  };
}

function deferred<T>() {
  let resolvePromise: (value: T) => void = () => {
    throw new Error("De promise is niet geïnitialiseerd");
  };
  const promise = new Promise<T>((resolve) => {
    resolvePromise = resolve;
  });
  function resolveWith(value: T): void {
    resolvePromise(value);
  }
  return { promise, resolve: resolveWith };
}

function portFixture() {
  const calls = {
    saves: [] as QuestionSet[],
    exports: 0,
    exportLocales: [] as Locale[],
    imports: 0,
  };
  const questions = questionsFixture();
  const port: QuestionEditorPort = {
    loadQuestions: () => Promise.resolve(questions),
    saveQuestions: (next) => {
      calls.saves.push(next);
      return Promise.resolve();
    },
    exportQuestions: (locale) => {
      calls.exports += 1;
      calls.exportLocales.push(locale);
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

async function renderEditor(fixture = portFixture()) {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(EditorApp as never, { port: fixture.port }) as never,
  );
  await flushEffects();
  await flushEffects();
  return { root, ...fixture };
}

async function renderEnglishEditor() {
  const fixture = portFixture();
  fixture.questions.title = {
    "nl-NL": "Nederlandse vragen",
    "en-GB": "English questions",
  };
  const locale: UiLocale = {
    locale: BRITISH_ENGLISH_LOCALE,
    strings: stringsFor(BRITISH_ENGLISH_LOCALE),
    setLocale: () => {},
  };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(UiLocaleContext.Provider as never, { value: locale }, [
      h(EditorApp as never, { port: fixture.port }) as never,
    ]) as never,
  );
  await flushEffects();
  await flushEffects();
  return { root, ...fixture };
}

Deno.test("preact editor: the question set title follows the active UI locale", async () => {
  const { root } = await renderEnglishEditor();
  assertIncludes(root.textContent, 'Set "English questions"');
});

Deno.test("preact editor: export passes the active UI locale to the editor port", async () => {
  const { root, calls } = await renderEnglishEditor();
  const copy = stringsFor(BRITISH_ENGLISH_LOCALE).editor;

  await clickIn(buttonWithText(root, copy.export));

  assertEquals(calls.exportLocales, [BRITISH_ENGLISH_LOCALE]);
});

Deno.test("preact editor: boot renders the steps, metadata, toolbar and wizard link", async () => {
  const { root } = await renderEditor();
  const steps = [...root.querySelectorAll(".editor-step")];
  assertEquals(steps.length, 2);
  assertEquals(
    must(root.querySelector(".editor-toolbar"), "werkbalk").getAttribute(
      "role",
    ),
    "group",
  );
  assertIncludes(root.textContent, "Verzameling");
  assertIncludes(root.textContent, "versie 3");
  assertIncludes(steps[0].textContent, "Stap 1: Basisgegevens");
  assertIncludes(steps[0].textContent, "1 vraag");
  assertEquals(
    must(root.querySelector('a[href="/"]'), "wizardlink").textContent,
    EDITOR_COPY.wizard,
  );
  const input = must(
    root.querySelector(`#${EDITOR_IMPORT_INPUT_ID}`),
    "importinvoer",
  );
  assertEquals(input.getAttribute("accept"), "application/json,.json");
  assertEquals(input.getAttribute("tabindex"), "-1");
  await assertNoAxeViolations(root, "vraageditor");
});

Deno.test("preact editor: loaded content uses the shared narrow measure", async () => {
  const { root } = await renderEditor();
  const narrow = must(root.querySelector(".narrow"), "narrow");

  assert(narrow.querySelector(".app-header"));
  assert(narrow.querySelector(".editor-steps"));
});

Deno.test("preact editor: disclosures use the shared SVG icon", async () => {
  const { root } = await renderEditor();
  const css = await Deno.readTextFile("src/ui/app-styles.css");

  assertEquals(root.querySelectorAll("svg.editor-disclosure").length, 3);
  assert(!css.includes('content: "▸"'));
  assert(!css.includes('content: "▾"'));
});

Deno.test("preact editor: question and locale selects use the shared native control", async () => {
  const { root } = await renderEditor();
  const selects = [...root.querySelectorAll("select")] as Element[];

  assertEquals(selects.length, 2);
  for (const select of selects) {
    assertEquals(
      select.parentElement?.getAttribute("class"),
      UI_CLASS.selectControl,
    );
  }
});

Deno.test("preact editor: the shared select preserves the WebKit tabindex", async () => {
  const { root } = await renderEditor();
  const select = must(
    root.querySelector(".editor-question .editor-grid select"),
    "typekeuze",
  );

  assertEquals(select.getAttribute("tabindex"), String(WEBKIT_TABINDEX));
});

Deno.test("preact editor: the add-locale select preserves its accessible name and update path", async () => {
  const { root } = await renderEditor();
  const select = must(root.querySelector(".editor-locales select"), "locale");
  assertEquals(select.getAttribute("aria-label"), EDITOR_COPY.localeLabel);
  assertEquals(root.querySelectorAll(".editor-locale-chip").length, 1);

  (select as unknown as { value: string }).value = "en-GB";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();

  assertEquals(root.querySelectorAll(".editor-locale-chip").length, 2);
  assertEquals(root.querySelector(".editor-locales select"), null);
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
    must(root.querySelector(".editor-question-head h3"), "samenvatting")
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
  assert(isString(calls.saves[0].updatedAt));
  assertIncludes(root.textContent, EDITOR_COPY.saved);
});

Deno.test("preact editor: export and import use the editor port and report honest outcomes", async () => {
  const { root, calls } = await renderEditor();
  await clickIn(buttonWithText(root, EDITOR_COPY.export));
  assertEquals(calls.exports, 1);
  assertIncludes(root.textContent, "/tmp/vragen.json");

  const input = must(
    root.querySelector(`#${EDITOR_IMPORT_INPUT_ID}`),
    "importinvoer",
  );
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
  assertIncludes(root.textContent, EDITOR_COPY.newStepTitle);
  await clickIn(buttonWithText(root, EDITOR_COPY.addQuestion));
  const editorQuestions = [...root.querySelectorAll(".editor-question")];
  assertEquals(editorQuestions.length, 2);
  const input = must(
    editorQuestions[1].querySelector(".editor-grid input"),
    "nieuwe vraaginvoer",
  );
  assertEquals(inputValue(input), "");
});

Deno.test("preact editor: an unknown question type is rejected at the select boundary", async () => {
  const { root } = await renderEditor();
  const select = must(
    root.querySelector(".editor-question .editor-grid select"),
    "typekeuze",
  );
  (select as unknown as { value: string }).value = "unknown";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();

  assertEquals(
    must(root.querySelector(".editor-question-head .editor-qid"), "metadata")
      .textContent,
    "basics.name · text",
  );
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

Deno.test("preact editor: metadata and option input names preserve their locale formatting", async () => {
  const { root } = await renderEditor();
  const meta = must(
    root.querySelector(".editor-question-head .editor-qid"),
    "metadata",
  );
  assertEquals(meta.textContent, "basics.name · text");

  const select = must(
    root.querySelector(".editor-question .editor-grid select"),
    "typekeuze",
  );
  (select as unknown as { value: string }).value = "radio";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
  await clickIn(buttonWithText(root, EDITOR_COPY.addOptionLabel));
  const optionInput = must(
    root.querySelector(".editor-option-row input"),
    "optie-invoer",
  );
  assertEquals(optionInput.getAttribute("aria-label"), "Optie 1 — Nederlands");
});

Deno.test("preact editor: remove names include context and contain the visible label", async () => {
  const { root } = await renderEditor();
  const steps = [...root.querySelectorAll(".editor-step")];
  const stepButtons = steps.map((step) =>
    buttonWithText(step, EDITOR_COPY.removeStep)
  );
  const question = must(root.querySelector(".editor-question"), "vraag");
  const questionButton = buttonWithText(question, EDITOR_COPY.removeQuestion);

  assertEquals(stepButtons.map((button) => button.getAttribute("aria-label")), [
    'Stap verwijderen (1: "Basisgegevens")',
    'Stap verwijderen (2: "Foto")',
  ]);
  assertEquals(
    questionButton.getAttribute("aria-label"),
    'Vraag "Naam" (basics.name) verwijderen',
  );
  for (const button of [...stepButtons, questionButton]) {
    assertIncludes(
      (button.getAttribute("aria-label") ?? "").toLowerCase(),
      button.textContent.trim().toLowerCase(),
    );
  }
});

Deno.test("preact editor: option remove names include the option position", async () => {
  const { root } = await renderEditor();
  const select = must(
    root.querySelector(".editor-question .editor-grid select"),
    "typekeuze",
  );
  (select as unknown as { value: string }).value = "radio";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
  await clickIn(buttonWithText(root, EDITOR_COPY.addOptionLabel));
  await clickIn(buttonWithText(root, EDITOR_COPY.addOptionLabel));
  const names = [...root.querySelectorAll(".editor-option-row")].map((row) =>
    must(row.querySelector("button"), "optie verwijderen").getAttribute(
      "aria-label",
    )
  );

  assertEquals(names, ["Optie 1 verwijderen", "Optie 2 verwijderen"]);
});

Deno.test("preact editor: multi-control fields use labelled groups without nesting labels", async () => {
  const { root } = await renderEditor();
  const localised = must(root.querySelector(".editor-locale-fields"), "talen");
  const localisedField = must(localised.parentElement, "taalgroep");
  const singleInput = must(
    root.querySelector(".editor-step .editor-grid input"),
    "enkelveld",
  );

  assertEquals(localisedField.tagName.toLowerCase(), "div");
  assertEquals(localisedField.getAttribute("role"), "group");
  assertEquals(
    localisedField.getAttribute("aria-label"),
    EDITOR_COPY.stepTitleLabel,
  );
  assert(singleInput.closest("label"));

  const select = must(
    root.querySelector(".editor-question .editor-grid select"),
    "typekeuze",
  );
  (select as unknown as { value: string }).value = "radio";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
  const options = must(root.querySelector(".editor-options"), "opties");
  const optionsField = must(options.parentElement, "optiegroep");

  assertEquals(optionsField.tagName.toLowerCase(), "div");
  assertEquals(optionsField.getAttribute("role"), "group");
  assertEquals(
    optionsField.getAttribute("aria-label"),
    EDITOR_COPY.optionsLabel,
  );
  assertEquals(root.querySelectorAll("label label").length, 0);
  await assertNoAxeViolations(root, "vraageditor-groepen");
});

Deno.test("preact editor: steps and questions have an ordered heading structure", async () => {
  const { root } = await renderEditor();
  const stepHeadings = [...root.querySelectorAll(".editor-step > summary h2")];
  const questionHeadings = [...root.querySelectorAll(".editor-question h3")];

  assertEquals(root.querySelectorAll("h1").length, 1);
  assertEquals(stepHeadings.length, 2);
  assertIncludes(stepHeadings[0]?.textContent ?? "", "Stap 1: Basisgegevens");
  assertEquals(questionHeadings.length, 1);
  assertEquals(questionHeadings[0]?.textContent, "Naam");
  await assertNoAxeViolations(root, "vraageditor-koppen");
});

Deno.test("preact editor: qid editing preserves the question row and its local state", async () => {
  const { root } = await renderEditor();
  const details = must(root.querySelector(".editor-question"), "vraag");
  (details as unknown as { open: boolean }).open = true;
  const qidInput = must(
    root.querySelector(".editor-question .editor-grid > label.field input"),
    "qid-invoer",
  );
  focusIn(qidInput);

  await typeIn(qidInput, "basics.changed");

  const current = must(root.querySelector(".editor-question"), "vraag");
  assert(current === details);
  assert(focusedInHarness() === qidInput);
  assertEquals((current as unknown as { open: boolean }).open, true);
});

Deno.test("preact editor: a late boot cannot overwrite a newer question-set port", async () => {
  const first = portFixture();
  first.questions.title = "First set";
  const firstLoad = deferred<QuestionSet>();
  first.port.loadQuestions = () => firstLoad.promise;
  const second = portFixture();
  second.questions.title = "Second set";
  const doc = createPreactDocument();
  renderInto(doc, h(EditorApp as never, { port: first.port }) as never);
  await flushEffects();
  const root = renderInto(
    doc,
    h(EditorApp as never, { port: second.port }) as never,
  );
  await flushEffects();
  await flushEffects();
  assertIncludes(root.textContent, "Second set");

  firstLoad.resolve(first.questions);
  await flushEffects();
  await flushEffects();

  assertIncludes(root.textContent, "Second set");
  assertEquals(root.textContent.includes("First set"), false);
});

Deno.test("preact editor: step removal preserves the surviving row identity and disclosure state", async () => {
  const { root } = await renderEditor();
  const steps = [...root.querySelectorAll(".editor-step")] as Element[];
  (steps[0] as unknown as { open: boolean }).open = true;
  (steps[1] as unknown as { open: boolean }).open = false;

  await clickIn(buttonWithText(steps[0], EDITOR_COPY.removeStep));
  await clickIn(buttonWithText(dialog(root), EDITOR_COPY.removeStep));

  const survivor = must(
    root.querySelector(".editor-step"),
    "overgebleven stap",
  );
  assert(survivor === steps[1]);
  assertEquals((survivor as unknown as { open: boolean }).open, false);
  assertIncludes(survivor.textContent, "Foto");
});

Deno.test("preact editor: question removal preserves the surviving row identity and disclosure state", async () => {
  const fixture = portFixture();
  fixture.questions.steps[0].questions.push({
    qid: "basics.email",
    type: "text",
    label: "E-mailadres",
    map: "basics.email",
  });
  const { root } = await renderEditor(fixture);
  const questions = [...root.querySelectorAll(".editor-question")] as Element[];
  (questions[0] as unknown as { open: boolean }).open = true;
  (questions[1] as unknown as { open: boolean }).open = false;

  await clickIn(buttonWithText(questions[0], EDITOR_COPY.removeQuestion));
  await clickIn(buttonWithText(dialog(root), EDITOR_COPY.removeQuestion));

  const survivor = must(
    root.querySelector(".editor-question"),
    "overgebleven vraag",
  );
  assert(survivor === questions[1]);
  assertEquals((survivor as unknown as { open: boolean }).open, false);
  assertIncludes(survivor.textContent, "E-mailadres");
});

Deno.test("preact editor: option removal preserves the surviving row identity", async () => {
  const fixture = portFixture();
  fixture.questions.steps[0].questions[0] = {
    qid: "basics.choice",
    type: "radio",
    label: "Keuze",
    options: ["Een", "Twee"],
  };
  const { root } = await renderEditor(fixture);
  const options = [...root.querySelectorAll(".editor-option-row")] as Element[];

  await clickIn(must(options[0].querySelector("button"), "optie verwijderen"));

  const survivor = must(
    root.querySelector(".editor-option-row"),
    "overgebleven optie",
  );
  assert(survivor === options[1]);
  assertEquals(
    inputValue(must(survivor.querySelector("input"), "optie-invoer")),
    "Twee",
  );
});

Deno.test("preact editor: cancelling step removal uses the shared dialog and preserves the step and focus", async () => {
  const { root } = await renderEditor();
  const native = stubNativeConfirm();
  try {
    const step = must(root.querySelector(".editor-step"), "stap");
    const trigger = buttonWithText(step, EDITOR_COPY.removeStep);
    focusIn(trigger);
    await clickIn(trigger);

    assertEquals(native.calls, []);
    const box = dialog(root);
    assertEquals(
      box.querySelector(".dialog__title")?.textContent,
      EDITOR_COPY.confirmRemoveStep("Basisgegevens"),
    );
    assertEquals(
      box.querySelector(".dialog__message")?.textContent,
      "De verwijdering wordt pas bewaard als je op Opslaan klikt.",
    );
    assertEquals(root.querySelectorAll(".editor-step").length, 2);

    await clickIn(buttonWithText(box, UI_NL_NL.common.cancel));
    assertEquals(root.querySelector(".dialog"), null);
    assertEquals(root.querySelectorAll(".editor-step").length, 2);
    assert(focusedInHarness() === trigger);
  } finally {
    native.restore();
  }
});

Deno.test("preact editor: confirming step removal deletes the step only from the shared dialog", async () => {
  const { root } = await renderEditor();
  const native = stubNativeConfirm();
  try {
    const step = must(root.querySelector(".editor-step"), "stap");
    await clickIn(buttonWithText(step, EDITOR_COPY.removeStep));
    assertEquals(native.calls, []);
    assertEquals(root.querySelectorAll(".editor-step").length, 2);

    await clickIn(buttonWithText(dialog(root), EDITOR_COPY.removeStep));
    assertEquals(root.querySelectorAll(".editor-step").length, 1);
    assertEquals(root.querySelector(".dialog"), null);
    assertIncludes(root.textContent, "Stap 1: Foto");
  } finally {
    native.restore();
  }
});

Deno.test("preact editor: confirming question removal uses the shared dialog instead of native confirm", async () => {
  const { root } = await renderEditor();
  const native = stubNativeConfirm();
  try {
    const question = must(root.querySelector(".editor-question"), "vraag");
    await clickIn(buttonWithText(question, EDITOR_COPY.removeQuestion));

    assertEquals(native.calls, []);
    const box = dialog(root);
    assertEquals(
      box.querySelector(".dialog__title")?.textContent,
      EDITOR_COPY.confirmRemoveQuestion("Naam"),
    );
    assertEquals(root.querySelectorAll(".editor-question").length, 1);

    await clickIn(buttonWithText(box, EDITOR_COPY.removeQuestion));
    assertEquals(root.querySelector(".editor-question"), null);
    assertEquals(root.querySelector(".dialog"), null);
  } finally {
    native.restore();
  }
});

Deno.test("preact editor route: /beheer belongs to the Preact bundle pages", () => {
  assert((PREACT_PAGES as readonly string[]).includes(PAGE.beheer));
});
