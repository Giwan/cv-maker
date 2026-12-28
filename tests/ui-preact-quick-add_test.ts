import type { Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  disabledOf,
  firstField,
  flushEffects,
  focusedInHarness,
  focusIn,
  inputValue,
  renderInto,
} from "./preact-harness.ts";
import { TextareaField } from "../src/ui-preact/fields/textarea-field.tsx";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import type { Locale } from "../src/types/locale.ts";
import type {
  Question,
  QuestionSet,
  ResolvedQuestion,
} from "../src/types/questions.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { defaultQuestions } from "../src/questions.ts";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { QuickAddContext } from "../src/ui-preact/fields/quick-add-context.ts";

function makeQuestion(qid: string, maxLength?: number): ResolvedQuestion {
  return resolvedQuestion({
    qid,
    type: QUESTION_TYPE.textarea,
    label: "Tasks",
    maxLength,
  } as Question);
}

function build(
  value: unknown,
  qid = "highlights",
  locale: Locale = BRITISH_ENGLISH_LOCALE,
  maxLength?: number,
) {
  const doc = createPreactDocument();
  const calls: unknown[] = [];
  const question = makeQuestion(qid, maxLength);
  function Harness() {
    const [current, setCurrent] = useState<unknown>(value);
    return h(
      QuickAddContext.Provider,
      { value: true },
      h(TextareaField as never, {
        question,
        value: current,
        onAnswer: (qid: string, next: unknown) => {
          calls.push([qid, next]);
          setCurrent(next);
        },
      }),
    ) as never;
  }
  const root = renderInto(
    doc,
    h(Harness as never, {} as never) as never,
    locale,
  );
  return { root, calls };
}

function suggestions(root: Element): Element[] {
  return [...root.querySelectorAll(".quick-add__suggestion")] as Element[];
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} is missing in the test fixture`);
  return element;
}

Deno.test("quick add: an unconfigured textarea renders no suggestions or status", () => {
  const { root } = build("Existing task", "other");

  assertEquals(root.querySelector(".quick-add"), null);
  assertEquals(root.querySelector('[role="status"]'), null);
});

Deno.test("quick add: a configured textarea renders its label and English suggestions", () => {
  const { root } = build("");
  const buttons = suggestions(root);

  assertEquals(root.textContent.includes("Quick add:"), true);
  assertEquals(
    buttons.map((button) => button.textContent),
    ["Led weekly team meetings", "Trained new team members"],
  );
  assertEquals(
    buttons.every((button) => button.getAttribute("type") === "button"),
    true,
  );
  assertEquals(root.querySelector('[role="status"]')?.textContent, "");
});

Deno.test("quick add: a suggestion appends to empty text once and announces the addition", async () => {
  const { root, calls } = build("");
  const button = must(suggestions(root)[0], "first suggestion");
  focusIn(button);

  await clickIn(button);

  assertEquals(calls, [["highlights", "Led weekly team meetings"]]);
  assertEquals(
    inputValue(must(firstField(root), "textarea")),
    "Led weekly team meetings",
  );
  assertEquals(
    root.querySelector('[role="status"]')?.textContent,
    "Added task: Led weekly team meetings",
  );
  assert(focusedInHarness() === button);
});

Deno.test("quick add: suggestions trim existing text and append on every click", async () => {
  const { root, calls } = build("  First task  ");
  const buttons = suggestions(root);

  await clickIn(buttons[1]);
  await clickIn(buttons[0]);

  assertEquals(calls, [
    ["highlights", "First task\nTrained new team members"],
    [
      "highlights",
      "First task\nTrained new team members\nLed weekly team meetings",
    ],
  ]);
  assertEquals(
    inputValue(must(firstField(root), "textarea")),
    "First task\nTrained new team members\nLed weekly team meetings",
  );
});

Deno.test("quick add: Dutch suggestions and announcements come from the locale", async () => {
  const { root, calls } = build("", "highlights", DUTCH_LOCALE);
  const buttons = suggestions(root);

  assertEquals(root.textContent.includes("Snel toevoegen:"), true);
  assertEquals(
    buttons.map((button) => button.textContent),
    ["Wekelijkse teamvergaderingen geleid", "Nieuwe teamleden getraind"],
  );
  await clickIn(buttons[0]);
  assertEquals(calls, [["highlights", "Wekelijkse teamvergaderingen geleid"]]);
  assertEquals(
    root.querySelector('[role="status"]')?.textContent,
    "Taak toegevoegd: Wekelijkse teamvergaderingen geleid",
  );
});

Deno.test("quick add: a suggestion that fits maxLength remains enabled", () => {
  const { root } = build("1234", "highlights", BRITISH_ENGLISH_LOCALE, 29);
  const buttons = suggestions(root);

  assertEquals(buttons.length, 2);
  assertEquals(buttons.every((button) => !disabledOf(button)), true);
});

Deno.test("quick add: suggestions that would exceed maxLength are disabled", () => {
  const { root } = build("1234", "highlights", BRITISH_ENGLISH_LOCALE, 28);
  const buttons = suggestions(root);

  assertEquals(buttons.length, 2);
  assertEquals(buttons.every((button) => disabledOf(button)), true);
});

Deno.test("quick add: the textarea and suggestions share one container", () => {
  const { root } = build("");
  const textarea = must(firstField(root), "textarea");
  const container = must(
    textarea.closest(".textarea-field"),
    "textarea container",
  );

  assert(container.querySelector(".quick-add"));
});

function renderWizardWork(questions: QuestionSet): Element {
  const controller = createSessionController({
    questions,
    appVersion: "quick-add-test",
    locale: BRITISH_ENGLISH_LOCALE,
  });
  controller.startNewConcept();
  controller.goToStep(2);
  const doc = createPreactDocument();
  return renderInto(
    doc,
    h(Wizard as never, { controller }) as never,
    BRITISH_ENGLISH_LOCALE,
  );
}

async function addWorkEntry(root: Element): Promise<void> {
  await flushEffects();
  await clickIn(must(root.querySelector(".group-add"), "add work experience"));
}

Deno.test("quick add: the default question set enables suggestions in the wizard", async () => {
  const root = renderWizardWork(defaultQuestions());
  await addWorkEntry(root);

  assertEquals(suggestions(root).length, 2);
});

Deno.test("quick add: a custom question set does not inherit default suggestions", async () => {
  const questions = defaultQuestions();
  questions.id = "custom-set";
  const root = renderWizardWork(questions);
  await addWorkEntry(root);

  assertEquals(suggestions(root).length, 0);
});

Deno.test("quick add: skills textarea shows skill suggestions in English", () => {
  const { root } = build("", "skills", BRITISH_ENGLISH_LOCALE);
  const buttons = suggestions(root);

  assertEquals(root.textContent.includes("Quick add:"), true);
  assertEquals(
    buttons.map((button) => button.textContent),
    ["Teamwork", "Customer service", "Microsoft Office"],
  );
});

Deno.test("quick add: skills textarea shows skill suggestions in Dutch", () => {
  const { root } = build("", "skills", DUTCH_LOCALE);
  const buttons = suggestions(root);

  assertEquals(root.textContent.includes("Snel toevoegen:"), true);
  assertEquals(buttons.length, 3);
});
