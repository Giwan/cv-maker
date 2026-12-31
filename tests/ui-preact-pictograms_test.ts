import type { Element } from "deno-dom";
import { h } from "preact";
import { assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { createSessionController } from "../src/application/session-controller.ts";
import { defaultQuestions } from "../src/questions.ts";
import { contactStepIndex } from "../src/ui-preact/wizard-state.ts";
import {
  questionTypeIconPath,
  stepIconPath,
} from "../src/ui-preact/question-icons.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import type { QuestionSet } from "../src/types/questions.ts";

function renderWizard(questions: QuestionSet): Element {
  const controller = createSessionController({
    questions,
    appVersion: "parity-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  controller.goToStep(contactStepIndex(questions));
  const doc = createPreactDocument();
  return renderInto(
    doc,
    h(Wizard as never, { controller }) as never,
    DUTCH_LOCALE,
  );
}

function pathData(icon: Element | null): string | null {
  return icon?.querySelector("path")?.getAttribute("d") ?? null;
}

Deno.test("de wizard toont stap- en vragentype-pictogrammen", async () => {
  const questions = defaultQuestions();
  const root = renderWizard(questions);
  await flushEffects();

  const railIcons = root.querySelectorAll(".step-rail .rail-step svg");
  assertEquals(railIcons.length, questions.steps.length);
  const firstRailIcon = railIcons[0];
  assertEquals(firstRailIcon.getAttribute("aria-hidden"), "true");
  assertEquals(pathData(firstRailIcon), stepIconPath("contact"));

  const cardIcon = root.querySelector(
    '[data-qid="basics.name"] .card-title svg',
  );
  assertEquals(cardIcon?.getAttribute("aria-hidden"), "true");
  assertEquals(
    pathData(cardIcon ?? null),
    questionTypeIconPath(QUESTION_TYPE.text),
  );
});

Deno.test("een onbekende stap-id toont het terugvalpictogram", async () => {
  const base = defaultQuestions();
  const questions: QuestionSet = {
    ...base,
    steps: base.steps.map((step, index) =>
      index === 0 ? { ...step, id: "onbekende-stap" } : step
    ),
  };
  const root = renderWizard(questions);
  await flushEffects();

  const firstRailIcon = root.querySelector(".step-rail .rail-step svg");
  assertEquals(pathData(firstRailIcon ?? null), stepIconPath("onbekende-stap"));
});
