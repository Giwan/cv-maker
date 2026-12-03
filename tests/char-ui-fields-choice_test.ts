import type { Element } from "deno-dom";
import {
  asInput,
  changeValue,
  checkElement,
  createApiStub,
  createDocument,
  createFieldProbe,
  createGlobals,
  loadBaseUi,
  loadFields,
  makeQuestion,
  must,
} from "./char-ui-fixtures.ts";
import { assertEquals } from "./assert.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";

const doc = createDocument();
const globals = createGlobals(createApiStub());
await loadBaseUi(globals, doc);
await loadFields(globals, doc);

const OPTIONS = ["Amsterdam", "Rotterdam", "Utrecht"];

const build = (
  type: string,
  value: unknown,
  extra: Record<string, unknown> = {},
) => {
  const probe = createFieldProbe(globals);
  const question = makeQuestion(type, extra);
  return { probe, question, body: probe.renderInput(question, value) };
};

const inputs = (root: Element) =>
  [...root.querySelectorAll("input")] as Element[];

Deno.test("radio field: radiogroup with one checked input per option and stable name", () => {
  const { body } = build(QUESTION_TYPE.radio, "Rotterdam", {
    options: OPTIONS,
  });
  assertEquals(body.getAttribute("role"), "radiogroup");
  assertEquals(body.getAttribute("aria-labelledby"), "titel-test-vraag");
  const radios = inputs(body);
  assertEquals(radios.length, 3);
  assertEquals(
    radios.map((radio) => radio.getAttribute("name")),
    ["radio-test-vraag", "radio-test-vraag", "radio-test-vraag"],
  );
  assertEquals(
    radios.map((radio) => radio.getAttribute("id")),
    [
      "radio-test-vraag-Amsterdam",
      "radio-test-vraag-Rotterdam",
      "radio-test-vraag-Utrecht",
    ],
  );
  assertEquals(asInput(radios[0]).checked, false);
  assertEquals(asInput(radios[1]).checked, true);
  assertEquals(radios[0].getAttribute("tabindex"), "0");
});

Deno.test("radio field: checking an option reports its label and saves", () => {
  const { body, probe } = build(QUESTION_TYPE.radio, undefined, {
    options: OPTIONS,
  });
  checkElement(inputs(body)[2], true);
  assertEquals(probe.sets, ["Utrecht"]);
  assertEquals(probe.saves, 1);
});

Deno.test("radio field: current behaviour - unchecking a radio reports nothing", () => {
  const { body, probe } = build(QUESTION_TYPE.radio, "Utrecht", {
    options: OPTIONS,
  });
  checkElement(inputs(body)[2], false);
  assertEquals(probe.sets, []);
  assertEquals(probe.saves, 0);
});

Deno.test("radio field: labels wrap input plus span and use class choice", () => {
  const { body } = build(QUESTION_TYPE.radio, undefined, { options: OPTIONS });
  const label = body.querySelector("label");
  assertEquals(label?.getAttribute("class"), "choice");
  assertEquals(label?.getAttribute("for"), "radio-test-vraag-Amsterdam");
  assertEquals(label?.querySelector("span")?.textContent, "Amsterdam");
});

Deno.test("select field: placeholder becomes a first empty option", () => {
  const { body } = build(QUESTION_TYPE.select, "", {
    options: OPTIONS,
    placeholder: "Kies een stad",
  });
  const select = must(body.querySelector("select"));
  const options = [...select.querySelectorAll("option")];
  assertEquals(options.length, 4);
  assertEquals(options[0].getAttribute("value"), "");
  assertEquals(options[0].textContent, "Kies een stad");
});

Deno.test("select field: value binding selects the matching option and change reports it", () => {
  const { body, probe } = build(QUESTION_TYPE.select, "Utrecht", {
    options: OPTIONS,
  });
  const select = body.querySelector("select");
  assertEquals(asInput(select).value, "Utrecht");
  changeValue(select, "Amsterdam");
  assertEquals(probe.sets, ["Amsterdam"]);
  assertEquals(probe.saves, 1);
});

Deno.test("rating field: radiogroup with index-based ids regardless of option label", () => {
  const { body } = build(QUESTION_TYPE.rating, "Goed", {
    options: ["Matig", "Goed", "Zeer goed"],
  });
  assertEquals(body.getAttribute("role"), "radiogroup");
  assertEquals(body.getAttribute("class"), "rating");
  const radios = inputs(body);
  assertEquals(
    radios.map((radio) => radio.getAttribute("id")),
    ["rating-test-vraag-0", "rating-test-vraag-1", "rating-test-vraag-2"],
  );
  assertEquals(asInput(radios[1]).checked, true);
  assertEquals(
    body.querySelector("label")?.getAttribute("class"),
    "rating-option",
  );
});

Deno.test("rating field: checking an option reports the option label", () => {
  const { body, probe } = build(QUESTION_TYPE.rating, undefined, {
    options: ["Matig", "Goed"],
  });
  checkElement(inputs(body)[0], true);
  assertEquals(probe.sets, ["Matig"]);
});

Deno.test("picklist field: renders one checkbox per option inside a group", () => {
  const { body } = build(QUESTION_TYPE.picklist, [], { options: OPTIONS });
  assertEquals(body.getAttribute("role"), "group");
  assertEquals(body.getAttribute("aria-labelledby"), "titel-test-vraag");
  const boxes = inputs(body).filter((input) =>
    input.getAttribute("type") === "checkbox"
  );
  assertEquals(boxes.length, 3);
  assertEquals(boxes[0].getAttribute("id"), "pick-test-vraag-Amsterdam");
  assertEquals(boxes[0].getAttribute("tabindex"), "0");
});

Deno.test("picklist field: checking options builds the array in click order", () => {
  const { body, probe } = build(QUESTION_TYPE.picklist, [], {
    options: OPTIONS,
  });
  const boxes = inputs(body).filter((input) =>
    input.getAttribute("type") === "checkbox"
  );
  checkElement(boxes[2], true);
  checkElement(boxes[0], true);
  assertEquals(probe.sets, [["Utrecht"], ["Utrecht", "Amsterdam"]]);
  assertEquals(probe.saves, 2);
});

Deno.test("picklist field: unchecking the last option reports null instead of an empty array", () => {
  const { body, probe } = build(QUESTION_TYPE.picklist, ["Utrecht"], {
    options: OPTIONS,
  });
  const boxes = inputs(body).filter((input) =>
    input.getAttribute("type") === "checkbox"
  );
  assertEquals(asInput(boxes[2]).checked, true);
  checkElement(boxes[2], false);
  assertEquals(probe.sets, [null]);
});

Deno.test("picklist field: selected values outside the options are merged in as extra checkboxes", () => {
  const { body } = build(QUESTION_TYPE.picklist, ["Maastricht"], {
    options: OPTIONS,
  });
  const boxes = inputs(body).filter((input) =>
    input.getAttribute("type") === "checkbox"
  );
  assertEquals(boxes.length, 4);
  assertEquals(asInput(boxes[3]).checked, true);
  assertEquals(boxes[3].getAttribute("value"), "Maastricht");
});

Deno.test("picklist field: custom option form adds the typed value, saves and re-renders", () => {
  const { body, probe } = build(QUESTION_TYPE.picklist, [], {
    options: OPTIONS,
  });
  const form = must(body.querySelector("form"));
  const custom = form.querySelector('input[type="text"]');
  assertEquals(custom?.getAttribute("aria-label"), "Eigen optie toevoegen");
  asInput(custom).value = "Eindhoven";
  form.dispatchEvent(new Event("submit", { bubbles: true }));
  assertEquals(probe.sets, [["Eindhoven"]]);
  assertEquals(probe.saves, 1);
  assertEquals(probe.renders, 1);
});

Deno.test("picklist field: empty custom input does nothing", () => {
  const { body, probe } = build(QUESTION_TYPE.picklist, [], {
    options: OPTIONS,
  });
  const form = body.querySelector("form");
  form?.dispatchEvent(new Event("submit", { bubbles: true }));
  assertEquals(probe.sets, []);
  assertEquals(probe.renders, 0);
});

Deno.test("picklist field: allowCustom false hides the custom option form", () => {
  const { body } = build(QUESTION_TYPE.picklist, [], {
    options: OPTIONS,
    allowCustom: false,
  });
  assertEquals(body.querySelector("form"), null);
});
