import {
  asInput,
  createApiStub,
  createDocument,
  createFieldProbe,
  createGlobals,
  firstInput,
  loadBaseUi,
  loadFields,
  makeQuestion,
  typeValue,
} from "./char-ui-fixtures.ts";
import { assert, assertEquals } from "./assert.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";

const doc = createDocument();
const globals = createGlobals(createApiStub());
await loadBaseUi(globals, doc);
await loadFields(globals, doc);

const build = (
  type: string,
  value: unknown,
  extra: Record<string, unknown> = {},
) => {
  const probe = createFieldProbe(globals);
  const question = makeQuestion(type, extra);
  const body = probe.renderInput(question, value);
  return { probe, question, body };
};

Deno.test("text field: input with type text inside a label, id and aria-labelledby use the slugged qid", () => {
  const { body } = build(QUESTION_TYPE.text, "Giwan");
  const label = body;
  assertEquals(label.tagName.toLowerCase(), "label");
  assertEquals(label.getAttribute("class"), "field");
  const input = firstInput(body);
  assert(input);
  assertEquals(input?.getAttribute("type"), "text");
  assertEquals(input?.getAttribute("id"), "veld-test-vraag");
  assertEquals(input?.getAttribute("aria-labelledby"), "titel-test-vraag");
  assertEquals(asInput(input).value, "Giwan");
  assertEquals(input?.getAttribute("autocomplete"), "off");
  assertEquals(input?.getAttribute("tabindex"), null);
});

Deno.test("text field: default placeholder is 'Jouw antwoord' and question placeholder wins", () => {
  const plain = build(QUESTION_TYPE.text, "");
  assertEquals(
    firstInput(plain.body)?.getAttribute("placeholder"),
    "Jouw antwoord",
  );
  const custom = build(QUESTION_TYPE.text, "", { placeholder: "Bijv. Jan" });
  assertEquals(
    firstInput(custom.body)?.getAttribute("placeholder"),
    "Bijv. Jan",
  );
});

Deno.test("text field: non-string initial values become an empty input", () => {
  const { body } = build(QUESTION_TYPE.text, 42);
  assertEquals(asInput(firstInput(body)).value, "");
});

Deno.test("text field: input event reports the raw value and triggers one save", () => {
  const { body, probe } = build(QUESTION_TYPE.text, "");
  const input = firstInput(body);
  assert(input);
  typeValue(input, "  witruimte  ");
  assertEquals(probe.sets, ["  witruimte  "]);
  assertEquals(probe.saves, 1);
});

Deno.test("text field: inputMode and maxLength are passed through as attributes", () => {
  const { body } = build(QUESTION_TYPE.text, "", {
    inputMode: "email",
    maxLength: 12,
  });
  const input = firstInput(body);
  assertEquals(input?.getAttribute("inputmode"), "email");
  assertEquals(input?.getAttribute("maxlength"), "12");
});

Deno.test("textarea field: builds a textarea with default rows 4 and no inputmode", () => {
  const { body } = build(QUESTION_TYPE.textarea, "regels");
  const input = firstInput(body);
  assertEquals(input?.tagName.toLowerCase(), "textarea");
  assertEquals(input?.getAttribute("rows"), "4");
  assertEquals(input?.getAttribute("inputmode"), null);
  assertEquals(asInput(input).value, "regels");
});

Deno.test("textarea field: question rows override the default", () => {
  const { body } = build(QUESTION_TYPE.textarea, "", { rows: 8 });
  assertEquals(firstInput(body)?.getAttribute("rows"), "8");
});

Deno.test("date field: uses a native date input and passes the value through unchanged", () => {
  const { body } = build(QUESTION_TYPE.date, "2024-05");
  const input = firstInput(body);
  assertEquals(input?.getAttribute("type"), "date");
  assertEquals(asInput(input).value, "2024-05");
  assertEquals(input?.getAttribute("tabindex"), null);
});

Deno.test("date field: input event stores the raw date string", () => {
  const { body, probe } = build(QUESTION_TYPE.date, "");
  const input = firstInput(body);
  assert(input);
  typeValue(input, "2020-02-30");
  assertEquals(probe.sets, ["2020-02-30"]);
});

Deno.test("year field: input strips non-digits and caps at four characters", () => {
  const { body, probe } = build(QUESTION_TYPE.year, "");
  const input = firstInput(body);
  assert(input);
  typeValue(input, "20ab24xyz");
  assertEquals(asInput(input).value, "2024");
  assertEquals(probe.sets, ["2024"]);
  assertEquals(input?.getAttribute("maxlength"), "4");
  assertEquals(input?.getAttribute("pattern"), "[0-9]{4}");
  assertEquals(input?.getAttribute("inputmode"), "numeric");
});

Deno.test("year field: incomplete year shows the error and aria-invalid while still saving the value", () => {
  const { body, probe } = build(QUESTION_TYPE.year, "");
  const input = firstInput(body);
  assert(input);
  const error = body.querySelector(".field-error");
  assert(error);
  assertEquals(asInput(error).hidden, true);
  typeValue(input, "202");
  assertEquals(asInput(error).hidden, false);
  assertEquals(input?.getAttribute("aria-invalid"), "true");
  assertEquals(probe.sets, ["202"]);
  assertEquals(probe.saves, 1);
});

Deno.test("year field: a valid year within default bounds hides the error", () => {
  const { body } = build(QUESTION_TYPE.year, "");
  const input = firstInput(body);
  assert(input);
  typeValue(input, "2024");
  assertEquals(input?.getAttribute("aria-invalid"), "false");
  const error = body.querySelector(".field-error");
  assertEquals(asInput(error).hidden, true);
});

Deno.test("year field: error message names the default range 1950 to current year plus six", () => {
  const { body } = build(QUESTION_TYPE.year, "");
  const max = new Date().getFullYear() + 6;
  const error = body.querySelector(".field-error");
  assertEquals(error?.textContent, `Vul een jaartal tussen 1950 en ${max} in.`);
});

Deno.test("year field: question min and max override the range validation", () => {
  const { body } = build(QUESTION_TYPE.year, "", { min: 2000, max: 2010 });
  const input = firstInput(body);
  assert(input);
  typeValue(input, "2011");
  assertEquals(input?.getAttribute("aria-invalid"), "true");
  typeValue(input, "2005");
  assertEquals(input?.getAttribute("aria-invalid"), "false");
});

Deno.test("year field: empty input is not invalid", () => {
  const { body } = build(QUESTION_TYPE.year, "");
  const input = firstInput(body);
  assert(input);
  typeValue(input, "2024");
  typeValue(input, "");
  assertEquals(input?.getAttribute("aria-invalid"), "false");
});
