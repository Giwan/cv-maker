import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  firstField,
  flushEffects,
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { QID } from "../src/constants/qids.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { defaultQuestions } from "../src/questions.ts";
import { contactStepIndex } from "../src/ui-preact/probe-state.ts";
import { FieldCard } from "../src/ui-preact/fields/field-card.tsx";
import { TextField } from "../src/ui-preact/fields/text-field.tsx";
import { WizardSlice } from "../src/ui-preact/wizard-slice.tsx";
import type { Question } from "../src/types/questions.ts";

function makeQuestion(
  type: string,
  extra: Record<string, unknown> = {},
): Question {
  return {
    qid: "test.vraag",
    type: type as Question["type"],
    label: "Testvraag",
    ...extra,
  } as Question;
}

function renderCard(
  question: Question,
  filled: boolean,
  value: unknown = "",
): Element {
  const doc = createPreactDocument();
  return renderInto(
    doc,
    h(FieldCard as never, { question, filled }, [
      h(TextField as never, { question, value, onAnswer: () => {} }),
    ]) as never,
  );
}

function styleOf(element: Element): Record<string, string> {
  return (element as unknown as { style: Record<string, string> }).style;
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

Deno.test("preact card shell: title id, qid dataset and hidden check for an empty answer", () => {
  const card = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(card.getAttribute("data-qid"), "test.vraag");
  assertEquals(card.getAttribute("class"), "card card--half");
  const title = must(card.querySelector(".card-title"), "titel");
  assertEquals(title.getAttribute("id"), "titel-test-vraag");
  assertEquals(title.textContent, "Testvraag");
  const check = must(card.querySelector(".check"), "vinkje");
  assertEquals(check.getAttribute("aria-hidden"), "true");
  assertEquals(styleOf(check).visibility, "hidden");
  assertEquals(card.classList.contains("card--filled"), false);
});

Deno.test("preact card shell: a filled answer shows the check and the filled class", () => {
  const card = renderCard(makeQuestion(QUESTION_TYPE.text), true, "Giwan")
    .firstElementChild as Element;
  const check = must(card.querySelector(".check"), "vinkje");
  assertEquals(styleOf(check).visibility, "visible");
  assertEquals(card.classList.contains("card--filled"), true);
});

Deno.test("preact card shell: textarea cards span full width, text half", () => {
  const area = renderCard(makeQuestion(QUESTION_TYPE.textarea), false)
    .firstElementChild as Element;
  assertEquals(area.getAttribute("class"), "card card--full");
  const text = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(text.getAttribute("class"), "card card--half");
});

Deno.test("preact card shell: help text renders inside the head when present", () => {
  const withHelp = renderCard(
    makeQuestion(QUESTION_TYPE.text, { help: "Vul je naam in." }),
    false,
  ).firstElementChild as Element;
  assertEquals(
    withHelp.querySelector(".card-help")?.textContent,
    "Vul je naam in.",
  );
  const plain = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(plain.querySelector(".card-help"), null);
});

Deno.test("preact card shell: non-group cards have no group role", () => {
  const card = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(card.getAttribute("role"), null);
  assertEquals(card.getAttribute("aria-labelledby"), null);
});

function renderWizardSlice() {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "parity-test",
  });
  controller.startNewConcept();
  controller.goToStep(contactStepIndex(questions));
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(WizardSlice as never, { controller }) as never,
  );
  return { controller, root };
}

Deno.test("preact wizard slice: renders the real contact step with text inputs and the drivers-license radio", async () => {
  const { root } = renderWizardSlice();
  await flushEffects();
  const title = must(root.querySelector(".screen-title"), "schermtitel");
  assertEquals(title.textContent, "Contactgegevens");
  assertEquals(title.getAttribute("tabindex"), "-1");
  assertEquals(root.querySelector(".eyebrow")?.textContent, "CV-Maker");
  const nameInput = must(firstField(root), "naamveld");
  assertEquals(nameInput.tagName.toLowerCase(), "input");
  assertEquals(nameInput.getAttribute("id"), "veld-basics-name");
  assertEquals(nameInput.getAttribute("aria-labelledby"), "titel-basics-name");
  const card = must(root.querySelector(".card"), "kaart");
  assertEquals(card.getAttribute("data-qid"), "basics.name");
  const radioGroup = must(
    root.querySelector('[role="radiogroup"]'),
    "rijbewijs-radiogroep",
  );
  const radios = [...radioGroup.querySelectorAll("input")];
  assertEquals(radios.length, 2);
  assertEquals(
    radios.map((radio) => radio.getAttribute("name")),
    ["radio-basics-driversLicense", "radio-basics-driversLicense"],
  );
  assertEquals(
    radios[0].getAttribute("id"),
    "radio-basics-driversLicense-Ja",
  );
  assertEquals(radios[0].getAttribute("tabindex"), "0");
});

Deno.test("preact wizard slice: the unmigrated photo field keeps the honest notice card", async () => {
  const { root } = renderWizardSlice();
  await flushEffects();
  const photoCard = must(
    root.querySelector('[data-qid="basics.photo"]'),
    "fotokaart",
  );
  const helps = [...photoCard.querySelectorAll(".card-help")].map((element) =>
    element.textContent
  );
  assert(
    helps.some((text) => text.includes("nog niet gemigreerd")),
  );
});

Deno.test("preact wizard slice: typing drives the controller, revision and filled indicator", async () => {
  const { controller, root } = renderWizardSlice();
  await flushEffects();
  const before = controller.snapshot().revision;
  const area = must(firstField(root), "tekstveld");
  await typeIn(area, "Ik scherp graag teksten aan.");
  const snapshot = controller.snapshot();
  assertEquals(
    snapshot.concept?.answers[QID.name],
    "Ik scherp graag teksten aan.",
  );
  assert(snapshot.revision > before);
  assertEquals(inputValue(area), "Ik scherp graag teksten aan.");
  const check = must(root.querySelector(".check"), "vinkje");
  assertEquals(styleOf(check).visibility, "visible");
  const card = must(root.querySelector(".card"), "kaart");
  assertEquals(card.classList.contains("card--filled"), true);
  const dds = root.querySelectorAll("dd");
  assertEquals(dds[0]?.textContent, String(snapshot.revision));
  assertEquals(dds[1]?.textContent, "ja");
});

Deno.test("preact wizard slice: clearing the answer flips the indicator back and reports nee", async () => {
  const { controller, root } = renderWizardSlice();
  await flushEffects();
  const area = must(firstField(root), "tekstveld");
  await typeIn(area, "tekst");
  await typeIn(area, "");
  const snapshot = controller.snapshot();
  assertEquals(snapshot.concept?.answers[QID.name], undefined);
  const check = must(root.querySelector(".check"), "vinkje");
  assertEquals(styleOf(check).visibility, "hidden");
  const dds = root.querySelectorAll("dd");
  assertEquals(dds[1]?.textContent, "nee");
});
