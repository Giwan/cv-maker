import type { Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import {
  checkedOf,
  checkIn,
  clickIn,
  createPreactDocument,
  flushEffects,
  flushPreact,
  inputValue,
  renderInto,
  selectIn,
  submitIn,
  typeIn,
} from "./preact-harness.ts";
import { RadioField } from "../src/ui-preact/fields/radio-field.tsx";
import { RatingField } from "../src/ui-preact/fields/rating-field.tsx";
import { SelectField } from "../src/ui-preact/fields/select-field.tsx";
import { PicklistField } from "../src/ui-preact/fields/picklist-field.tsx";
import { focusedInHarness } from "./preact-harness.ts";
import type { AnswerFieldProps } from "../src/types/ui/fields.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";
import { QUESTION_TYPE, QUESTION_VARIANT } from "../src/constants/questions.ts";
import { ANSWER_NO, ANSWER_YES } from "../src/constants/answers.ts";
import { UI_CLASS } from "../src/constants/ui.ts";

type FieldComponent = (props: AnswerFieldProps) => Element;

const OPTIONS = ["Amsterdam", "Rotterdam", "Utrecht"];

function makeQuestion(
  type: string,
  extra: Record<string, unknown> = {},
): ResolvedQuestion {
  return resolvedQuestion({
    qid: "test.vraag",
    type: type as Question["type"],
    label: "Testvraag",
    ...extra,
  } as Question);
}

function build(
  component: FieldComponent,
  type: string,
  value: unknown,
  extra: Record<string, unknown> = {},
) {
  const doc = createPreactDocument();
  const sets: unknown[] = [];
  const question = makeQuestion(type, extra);
  let external: (next: unknown) => void = () => {};
  function Harness() {
    const [current, setCurrent] = useState<unknown>(value);
    external = setCurrent;
    return h(component as never, {
      question,
      value: current,
      onAnswer: (_qid: string, next: unknown) => {
        sets.push(next);
        setCurrent(next);
      },
    }) as never;
  }
  const root = renderInto(doc, h(Harness as never, {} as never) as never);
  const setExternal = async (next: unknown) => {
    external(next);
    await flushPreact();
  };
  return { root, sets, question, setExternal };
}

function inputs(root: Element): Element[] {
  return [...root.querySelectorAll("input")] as Element[];
}

function boxes(root: Element): Element[] {
  return inputs(root).filter((input) =>
    input.getAttribute("type") === "checkbox"
  );
}

function must(element: Element | null, what = "element"): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function radioBuild(value: unknown) {
  return build(RadioField as never, QUESTION_TYPE.radio, value, {
    options: OPTIONS,
  });
}

Deno.test("preact radio field: radiogroup with stable name, slugged ids, checked binding and tabindex 0", () => {
  const { root } = radioBuild("Rotterdam");
  const group = must(root.querySelector('[role="radiogroup"]'), "radiogroup");
  assertEquals(group.getAttribute("class"), "choices");
  assertEquals(group.getAttribute("aria-labelledby"), "titel-test-vraag");
  const radios = inputs(group);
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
  assertEquals(checkedOf(radios[0]), false);
  assertEquals(checkedOf(radios[1]), true);
  assertEquals(radios[0].getAttribute("tabindex"), "0");
});

Deno.test("preact radio field: checking an option reports its label", async () => {
  const { root, sets } = radioBuild(undefined);
  await checkIn(inputs(root)[2], true);
  assertEquals(sets, ["Utrecht"]);
});

Deno.test("preact radio field: clicking the selected radio deselects it (defect fix)", async () => {
  const { root, sets } = radioBuild("Utrecht");
  const target = inputs(root)[2];
  assertEquals(checkedOf(target), true);
  await clickIn(target);
  assertEquals(sets, [null]);
  assertEquals(checkedOf(inputs(root)[2]), false);
});

Deno.test("preact radio field: clicking a different radio keeps the normal selection path", async () => {
  const { root, sets } = radioBuild("Utrecht");
  const target = inputs(root)[0];
  await clickIn(target);
  assertEquals(sets, []);
  await checkIn(target, true);
  assertEquals(sets, ["Amsterdam"]);
});

Deno.test("preact radio field: a change that unchecks reports nothing", async () => {
  const { root, sets } = radioBuild("Utrecht");
  await checkIn(inputs(root)[2], false);
  assertEquals(sets, []);
});

Deno.test("preact radio field: labels wrap input plus span and use class choice", () => {
  const { root } = radioBuild(undefined);
  const label = must(root.querySelector("label"), "keuzelabel");
  assertEquals(label.getAttribute("class"), "choice");
  assertEquals(label.getAttribute("for"), "radio-test-vraag-Amsterdam");
  assertEquals(label.querySelector("span")?.textContent, "Amsterdam");
});

function switchBuild(value: unknown) {
  return build(RadioField as never, QUESTION_TYPE.radio, value, {
    options: [ANSWER_YES, ANSWER_NO],
    variant: QUESTION_VARIANT.switch,
  });
}

Deno.test("preact radio field: the switch variant renders one checkbox instead of a radiogroup", () => {
  const { root } = switchBuild(undefined);
  assertEquals(root.querySelector('[role="radiogroup"]'), null);
  const boxes = root.querySelectorAll('input[type="checkbox"]');
  assertEquals(boxes.length, 1);
  const box = boxes[0];
  assertEquals(box.getAttribute("id"), "veld-test-vraag");
  assertEquals(box.getAttribute("aria-labelledby"), "titel-test-vraag");
  assertEquals(checkedOf(box), false);
  assertEquals(root.querySelectorAll(".yes-no-switch__track").length, 1);
});

Deno.test("preact radio field: the switch is checked only for the yes answer", () => {
  assertEquals(
    checkedOf(
      must(
        switchBuild(ANSWER_YES).root.querySelector('input[type="checkbox"]'),
        "schakelaar",
      ),
    ),
    true,
  );
  assertEquals(
    checkedOf(
      must(
        switchBuild(ANSWER_NO).root.querySelector('input[type="checkbox"]'),
        "schakelaar",
      ),
    ),
    false,
  );
});

Deno.test("preact radio field: toggling the switch reports the yes and no answers", async () => {
  const { root, sets } = switchBuild(undefined);
  const box = must(root.querySelector('input[type="checkbox"]'), "schakelaar");
  await checkIn(box, true);
  await checkIn(box, false);
  assertEquals(sets, [ANSWER_YES, ANSWER_NO]);
});

function selectBuild(value: unknown, extra: Record<string, unknown> = {}) {
  return build(SelectField as never, QUESTION_TYPE.select, value, {
    options: OPTIONS,
    ...extra,
  });
}

Deno.test("preact select field: placeholder becomes a first empty option", () => {
  const { root } = selectBuild("", { placeholder: "Kies een stad" });
  const select = must(root.querySelector("select"), "select");
  const options = [...select.querySelectorAll("option")];
  assertEquals(options.length, 4);
  assertEquals(options[0].getAttribute("value"), "");
  assertEquals(options[0].textContent, "Kies een stad");
});

Deno.test("preact select field: without placeholder there is no empty option", () => {
  const { root } = selectBuild("");
  const select = must(root.querySelector("select"), "select");
  assertEquals(select.querySelectorAll("option").length, 3);
});

Deno.test("preact select field: value binding selects the matching option and change reports it", async () => {
  const { root, sets } = selectBuild("Utrecht");
  const select = must(root.querySelector("select"), "select");
  assertEquals(inputValue(select), "Utrecht");
  assertEquals(select.getAttribute("id"), "veld-test-vraag");
  assertEquals(select.getAttribute("aria-labelledby"), "titel-test-vraag");
  await selectIn(select, "Amsterdam");
  assertEquals(sets, ["Amsterdam"]);
});

Deno.test("preact select field: the native select uses the shared control wrapper", () => {
  const { root } = selectBuild("Utrecht");
  const select = must(root.querySelector("select"), "select");

  assertEquals(select.tagName.toLowerCase(), "select");
  assertEquals(
    select.parentElement?.getAttribute("class"),
    UI_CLASS.selectControl,
  );
});

Deno.test("preact select field: an externally changed answer re-renders the selection", async () => {
  const { root, setExternal } = selectBuild("Utrecht");

  await setExternal("Amsterdam");

  assertEquals(
    inputValue(must(root.querySelector("select"), "select")),
    "Amsterdam",
  );
});

function ratingBuild(value: unknown) {
  return build(RatingField as never, QUESTION_TYPE.rating, value, {
    options: ["Matig", "Goed", "Zeer goed"],
  });
}

Deno.test("preact rating field: radiogroup with index-based ids regardless of option label", () => {
  const { root } = ratingBuild("Goed");
  const group = must(root.querySelector('[role="radiogroup"]'), "radiogroup");
  assertEquals(group.getAttribute("class"), "rating");
  assertEquals(group.getAttribute("aria-labelledby"), "titel-test-vraag");
  const radios = inputs(group);
  assertEquals(
    radios.map((radio) => radio.getAttribute("id")),
    ["rating-test-vraag-0", "rating-test-vraag-1", "rating-test-vraag-2"],
  );
  assertEquals(checkedOf(radios[1]), true);
  assertEquals(
    group.querySelector("label")?.getAttribute("class"),
    "rating-option",
  );
  assertEquals(radios[0].getAttribute("tabindex"), "0");
});

Deno.test("preact rating field: checking an option reports the option label", async () => {
  const { root, sets } = ratingBuild(undefined);
  await checkIn(inputs(root)[0], true);
  assertEquals(sets, ["Matig"]);
});

Deno.test("preact rating field: clicking the selected rating keeps the selection (standard radio behaviour)", async () => {
  const { root, sets } = ratingBuild("Goed");
  await clickIn(inputs(root)[1]);
  assertEquals(sets, []);
  assertEquals(checkedOf(inputs(root)[1]), true);
});

Deno.test("preact rating field: no clear button is rendered while nothing is selected", () => {
  const { root } = ratingBuild(undefined);
  assertEquals(root.querySelector("button"), null);
});

Deno.test("preact rating field: the clear button appears once a rating is selected", async () => {
  const { root } = ratingBuild(undefined);
  await checkIn(inputs(root)[0], true);
  const button = must(root.querySelector("button"), "wisknop");
  assertEquals(button.textContent.includes("Wissen"), true);
});

Deno.test("preact rating field: the clear button unsets the answer and focuses the first radio", async () => {
  const { root, sets } = ratingBuild("Goed");
  const button = must(root.querySelector("button"), "wisknop");
  await clickIn(button);
  assertEquals(sets, [null]);
  assertEquals(checkedOf(inputs(root)[1]), false);
  await flushEffects();
  assertEquals(
    focusedInHarness()?.getAttribute("id"),
    "rating-test-vraag-0",
  );
  assertEquals(root.querySelector("button"), null);
});

function picklistBuild(
  value: unknown,
  extra: Record<string, unknown> = {},
) {
  return build(PicklistField as never, QUESTION_TYPE.picklist, value, {
    options: OPTIONS,
    ...extra,
  });
}

Deno.test("preact picklist field: renders one checkbox per option inside a group", () => {
  const { root } = picklistBuild([]);
  const group = must(root.querySelector('[role="group"]'), "groep");
  assertEquals(group.getAttribute("class"), "picklist");
  assertEquals(group.getAttribute("aria-labelledby"), "titel-test-vraag");
  const list = boxes(group);
  assertEquals(list.length, 3);
  assertEquals(list[0].getAttribute("id"), "pick-test-vraag-Amsterdam");
  assertEquals(list[0].getAttribute("tabindex"), "0");
});

Deno.test("preact picklist field: checking options builds the array in click order", async () => {
  const { root, sets } = picklistBuild([]);
  await checkIn(boxes(root)[2], true);
  await checkIn(boxes(root)[0], true);
  assertEquals(sets, [["Utrecht"], ["Utrecht", "Amsterdam"]]);
});

Deno.test("preact picklist field: unchecking the last option reports null instead of an empty array", async () => {
  const { root, sets } = picklistBuild(["Utrecht"]);
  const list = boxes(root);
  assertEquals(checkedOf(list[2]), true);
  await checkIn(list[2], false);
  assertEquals(sets, [null]);
});

Deno.test("preact picklist field: selected values outside the options are merged in as extra checkboxes", () => {
  const { root } = picklistBuild(["Maastricht"]);
  const list = boxes(root);
  assertEquals(list.length, 4);
  assertEquals(checkedOf(list[3]), true);
  assertEquals(inputValue(list[3]), "Maastricht");
});

Deno.test("preact picklist field: custom option form adds the typed value and focuses the new checkbox", async () => {
  const { root, sets } = picklistBuild([]);
  const form = must(root.querySelector("form"), "eigen-optie-formulier");
  const custom = must(
    form.querySelector('input[type="text"]'),
    "eigen-optie-veld",
  );
  assertEquals(custom.getAttribute("aria-label"), "Eigen optie toevoegen");
  assertEquals(custom.getAttribute("placeholder"), "Eigen toevoegen");
  assertEquals(custom.getAttribute("id"), "pick-custom-test-vraag");
  await typeIn(custom, "Eindhoven");
  await submitIn(form);
  assertEquals(sets, [["Eindhoven"]]);
  await flushEffects();
  const added = boxes(root).find(
    (box) => inputValue(box) === "Eindhoven",
  );
  assertEquals(checkedOf(must(added ?? null, "nieuwe checkbox")), true);
  assertEquals(
    focusedInHarness()?.getAttribute("id"),
    "pick-test-vraag-Eindhoven",
  );
  assertEquals(
    inputValue(must(
      root.querySelector('input[type="text"]'),
      "eigen-optie-veld",
    )),
    "",
  );
});

Deno.test("preact picklist field: empty custom input does nothing", async () => {
  const { root, sets } = picklistBuild([]);
  await submitIn(root.querySelector("form"));
  assertEquals(sets, []);
});

Deno.test("preact picklist field: allowCustom false hides the custom option form", () => {
  const { root } = picklistBuild([], { allowCustom: false });
  assertEquals(root.querySelector("form"), null);
});

Deno.test("preact picklist field: the add button is a submit text-button with the add icon and tabindex 0", () => {
  const { root } = picklistBuild([]);
  const button = must(root.querySelector("button"), "toevoegknop");
  assertEquals(button.getAttribute("type"), "submit");
  assertEquals(button.getAttribute("class"), "text-button");
  assertEquals(button.getAttribute("tabindex"), "0");
  assert(button.textContent.includes("Toevoegen"));
  assertEquals(
    button.querySelector("svg")?.getAttribute("aria-hidden"),
    "true",
  );
});

Deno.test("preact choice fields: an externally changed answer re-renders the selection", async () => {
  const { root, setExternal } = radioBuild("Utrecht");
  assertEquals(checkedOf(inputs(root)[2]), true);
  await setExternal("Amsterdam");
  assertEquals(checkedOf(inputs(root)[0]), true);
  assertEquals(checkedOf(inputs(root)[2]), false);
});
