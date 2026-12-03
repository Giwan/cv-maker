import type { Element } from "deno-dom";
import {
  activeInHarness,
  createApiStub,
  createDocument,
  createFieldProbe,
  createGlobals,
  firstInput,
  loadBaseUi,
  loadFields,
  makeQuestion,
  must,
  resetActiveElement,
  typeValue,
} from "./char-ui-fixtures.ts";
import { assert, assertEquals } from "./assert.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";

const doc = createDocument();
const globals = createGlobals(createApiStub());
await loadBaseUi(globals, doc);
await loadFields(globals, doc);

const styleOf = (element: Element) =>
  (element as unknown as { style: Record<string, string> }).style;

function buildCard(
  type: string,
  value: unknown,
  extra: Record<string, unknown> = {},
) {
  const probe = createFieldProbe(globals);
  const question = makeQuestion(type, extra);
  const body = probe.renderInput(question, value);
  const card = probe.cardShell(question, body, {
    value: () => probe.sets.length ? probe.sets[probe.sets.length - 1] : value,
  });
  doc.body.appendChild(card);
  return { probe, question, body, card };
}

Deno.test("card shell: title id, qid dataset and hidden check for an empty answer", () => {
  const { card } = buildCard(QUESTION_TYPE.text, "");
  assertEquals(card.getAttribute("data-qid"), "test.vraag");
  assertEquals(card.getAttribute("class"), "card card--half");
  const title = must(card.querySelector(".card-title"), "titel");
  assertEquals(title.getAttribute("id"), "titel-test-vraag");
  assertEquals(title.textContent, "Testvraag");
  const check = must(card.querySelector(".check"), "vinkje");
  assertEquals(check.getAttribute("aria-hidden"), "true");
  assertEquals(styleOf(check).visibility, "hidden");
  assertEquals(card.classList.contains("card--filled"), false);
  card.remove();
});

Deno.test("card shell: a filled initial answer shows the check and the filled class", () => {
  const { card } = buildCard(QUESTION_TYPE.text, "Giwan");
  const check = must(card.querySelector(".check"), "vinkje");
  assertEquals(styleOf(check).visibility, "visible");
  assertEquals(card.classList.contains("card--filled"), true);
  card.remove();
});

Deno.test("card shell: typing flips the indicator to filled and clearing flips it back", () => {
  const { body, card } = buildCard(QUESTION_TYPE.text, "");
  const input = firstInput(body);
  const check = must(card.querySelector(".check"), "vinkje");
  typeValue(input, "x");
  assertEquals(styleOf(check).visibility, "visible");
  assertEquals(card.classList.contains("card--filled"), true);
  typeValue(input, "");
  assertEquals(styleOf(check).visibility, "hidden");
  assertEquals(card.classList.contains("card--filled"), false);
  card.remove();
});

Deno.test("card shell: textarea and period cards span full width, others half", () => {
  const area = buildCard(QUESTION_TYPE.textarea, "");
  assertEquals(area.card.getAttribute("class"), "card card--full");
  area.card.remove();
  const period = buildCard(QUESTION_TYPE.period, null);
  assertEquals(period.card.getAttribute("class"), "card card--full");
  period.card.remove();
  const date = buildCard(QUESTION_TYPE.date, "");
  assertEquals(date.card.getAttribute("class"), "card card--half");
  date.card.remove();
});

Deno.test("card shell: help text renders inside the head when present", () => {
  const { card } = buildCard(QUESTION_TYPE.text, "", {
    help: "Vul je naam in.",
  });
  assertEquals(
    card.querySelector(".card-help")?.textContent,
    "Vul je naam in.",
  );
  card.remove();
  const plain = buildCard(QUESTION_TYPE.text, "");
  assertEquals(plain.card.querySelector(".card-help"), null);
  plain.card.remove();
});

Deno.test("card shell: non-group cards have no group role", () => {
  const { card } = buildCard(QUESTION_TYPE.text, "");
  assertEquals(card.getAttribute("role"), null);
  assertEquals(card.getAttribute("aria-labelledby"), null);
  card.remove();
});

Deno.test("focusTitle: focuses the screen title element when present", () => {
  const dom = globals.cvDom as {
    focusTitle: () => void;
    h: (...args: unknown[]) => Element;
  };
  const title = dom.h("h1", {
    class: "screen-title",
    tabindex: "-1",
    text: "Titel",
  });
  doc.body.appendChild(title);
  dom.focusTitle();
  assert(activeInHarness() === title);
  title.remove();
});

Deno.test("focusTitle: current behaviour - without a screen title nothing happens", () => {
  const dom = globals.cvDom as { focusTitle: () => void };
  resetActiveElement();
  dom.focusTitle();
  assertEquals(activeInHarness(), null);
});
