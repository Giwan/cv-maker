import type { Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import {
  checkedOf,
  checkIn,
  createPreactDocument,
  disabledOf,
  flushPreact,
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { DateField } from "../src/ui-preact/fields/date-field.tsx";
import { PeriodField } from "../src/ui-preact/fields/period-field.tsx";
import { YearField } from "../src/ui-preact/fields/year-field.tsx";
import type { AnswerFieldProps } from "../src/types/ui/fields.ts";
import type { Question } from "../src/types/questions.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { PRESENT } from "../src/constants/answers.ts";

type FieldComponent = (props: AnswerFieldProps) => Element;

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

function periodBuild(value: unknown) {
  return build(PeriodField as never, QUESTION_TYPE.period, value);
}

function must(element: Element | null, what = "element"): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function parts(root: Element) {
  return {
    van: must(root.querySelector('[id$="-van"]'), "van-veld"),
    tot: must(root.querySelector('[id$="-tot"]'), "tot-veld"),
    heden: must(root.querySelector('[id$="-heden"]'), "heden-vak"),
  };
}

Deno.test("preact period field: empty value renders empty date inputs and an unchecked heden box", () => {
  const { root } = periodBuild(null);
  const group = must(root.querySelector('[role="group"]'), "groep");
  assertEquals(group.getAttribute("class"), "period");
  assertEquals(group.getAttribute("aria-labelledby"), "titel-test-vraag");
  const { van, tot, heden } = parts(root);
  assertEquals(van.getAttribute("type"), "date");
  assertEquals(tot.getAttribute("type"), "date");
  assertEquals(inputValue(van), "");
  assertEquals(inputValue(tot), "");
  assertEquals(checkedOf(heden), false);
  assertEquals(disabledOf(tot), false);
  assertEquals(heden.getAttribute("tabindex"), "0");
});

Deno.test("preact period field: ids share the periode-slug base and aria labels combine card title and field label", () => {
  const { root } = periodBuild(null);
  const { van, tot, heden } = parts(root);
  assertEquals(van.getAttribute("id"), "periode-test-vraag-van");
  assertEquals(
    van.getAttribute("aria-labelledby"),
    "titel-test-vraag periode-test-vraag-van-label",
  );
  assertEquals(
    tot.getAttribute("aria-labelledby"),
    "titel-test-vraag periode-test-vraag-tot-label",
  );
  assertEquals(
    heden.getAttribute("aria-labelledby"),
    "titel-test-vraag periode-test-vraag-heden-label",
  );
});

Deno.test("preact period field: a bare year is converted to the first of January for the date input", () => {
  const { root } = periodBuild({ van: "2019", tot: "2024-05" });
  const { van, tot } = parts(root);
  assertEquals(inputValue(van), "2019-01-01");
  assertEquals(inputValue(tot), "2024-05-01");
});

Deno.test("preact period field: heden sentinel checks the box, blanks and disables the tot input", () => {
  const { root } = periodBuild({ van: "2019-01-01", tot: PRESENT });
  const { tot, heden } = parts(root);
  assertEquals(checkedOf(heden), true);
  assertEquals(inputValue(tot), "");
  assertEquals(disabledOf(tot), true);
});

Deno.test("preact period field: typing van reports an object with empty tot", async () => {
  const { root, sets } = periodBuild(null);
  const { van } = parts(root);
  await typeIn(van, "2020-06-01");
  assertEquals(sets, [{ van: "2020-06-01", tot: "" }]);
});

Deno.test("preact period field: checking heden reports the heden sentinel as tot and disables tot", async () => {
  const { root, sets } = periodBuild(null);
  const { van, heden } = parts(root);
  await typeIn(van, "2020-06-01");
  await checkIn(heden, true);
  assertEquals(sets[1], { van: "2020-06-01", tot: PRESENT });
  assertEquals(disabledOf(parts(root).tot), true);
});

Deno.test("preact period field: clearing van after typing reports null", async () => {
  const { root, sets } = periodBuild(null);
  const { van } = parts(root);
  await typeIn(van, "2020-06-01");
  await typeIn(van, "");
  assertEquals(sets[1], null);
});

Deno.test("preact period field: heden without van reports null instead of an inconsistent object (defect fix)", async () => {
  const { root, sets } = periodBuild(null);
  const { heden } = parts(root);
  await checkIn(heden, true);
  assertEquals(sets, [null]);
  assertEquals(checkedOf(parts(root).heden), true);
});

Deno.test("preact period field: tot without van reports null but keeps the typed date visible (defect fix)", async () => {
  const { root, sets } = periodBuild(null);
  const { tot } = parts(root);
  await typeIn(tot, "2021-06-01");
  assertEquals(sets, [null]);
  assertEquals(inputValue(parts(root).tot), "2021-06-01");
});

Deno.test("preact period field: tot typed before van joins the report once van is filled", async () => {
  const { root, sets } = periodBuild(null);
  const { van, tot } = parts(root);
  await typeIn(tot, "2021-06-01");
  await typeIn(van, "2020-06-01");
  assertEquals(sets[1], { van: "2020-06-01", tot: "2021-06-01" });
});

Deno.test("preact period field: unchecking heden re-enables tot and reports null when both empty", async () => {
  const { root, sets } = periodBuild({ van: "", tot: PRESENT });
  const { tot, heden } = parts(root);
  await checkIn(heden, false);
  assertEquals(disabledOf(tot), false);
  assertEquals(sets, [null]);
});

Deno.test("preact period field: typed tot value survives in the disabled input while heden is checked", async () => {
  const { root, sets } = periodBuild(null);
  const { van, tot, heden } = parts(root);
  await typeIn(van, "2020-06-01");
  await typeIn(tot, "2021-06-01");
  await checkIn(heden, true);
  assertEquals(inputValue(parts(root).tot), "2021-06-01");
  assertEquals(sets[2], { van: "2020-06-01", tot: PRESENT });
});

Deno.test("preact period field: unchecking heden revives the surviving tot value in the report", async () => {
  const { root, sets } = periodBuild(null);
  const { van, tot, heden } = parts(root);
  await typeIn(van, "2020-06-01");
  await typeIn(tot, "2021-06-01");
  await checkIn(heden, true);
  await checkIn(parts(root).heden, false);
  assertEquals(sets[3], { van: "2020-06-01", tot: "2021-06-01" });
});

Deno.test("preact period field: visible labels are Van, Tot and Nog bezig (heden)", () => {
  const { root } = periodBuild(null);
  const labels = [...root.querySelectorAll(".field-label")].map((element) =>
    element.textContent
  );
  assertEquals(labels, ["Van", "Tot"]);
  assert(root.textContent.includes("Nog bezig (heden)"));
});

Deno.test("preact period field: an externally changed answer resets the local input state", async () => {
  const { root, setExternal } = periodBuild(null);
  const { van } = parts(root);
  await typeIn(van, "2020-06-01");
  await setExternal({ van: "2015-03-01", tot: PRESENT });
  const next = parts(root);
  assertEquals(inputValue(next.van), "2015-03-01");
  assertEquals(checkedOf(next.heden), true);
  assertEquals(disabledOf(next.tot), true);
});

Deno.test("preact period field: local incomplete editing survives the controller round-trip", async () => {
  const { root, sets } = periodBuild(null);
  const { tot } = parts(root);
  await typeIn(tot, "2021-06-01");
  assertEquals(sets, [null]);
  assertEquals(inputValue(parts(root).tot), "2021-06-01");
});

function dateBuild(value: unknown) {
  return build(DateField as never, QUESTION_TYPE.date, value);
}

Deno.test("preact date field: date input inside a label with slugged id and aria-labelledby", () => {
  const { root } = dateBuild("2024-05-01");
  const label = root.querySelector("label");
  assertEquals(label?.getAttribute("class"), "field");
  assertEquals(label?.getAttribute("for"), "veld-test-vraag");
  const input = must(root.querySelector("input"), "datumveld");
  assertEquals(input.getAttribute("type"), "date");
  assertEquals(input.getAttribute("autocomplete"), "off");
  assertEquals(input.getAttribute("aria-labelledby"), "titel-test-vraag");
  assertEquals(inputValue(input), "2024-05-01");
});

Deno.test("preact date field: non-present values render empty and input reports the raw value", async () => {
  const { root, sets } = dateBuild(null);
  const input = must(root.querySelector("input"), "datumveld");
  assertEquals(inputValue(input), "");
  await typeIn(input, "2024-05-01");
  assertEquals(sets, ["2024-05-01"]);
});

Deno.test("preact date field: clearing the input reports an empty string", async () => {
  const { root, sets } = dateBuild("2024-05-01");
  const input = must(root.querySelector("input"), "datumveld");
  await typeIn(input, "");
  assertEquals(sets, [""]);
});

Deno.test("preact year field: an externally changed answer resets incomplete local input", async () => {
  const doc = createPreactDocument();
  const sets: unknown[] = [];
  const question = makeQuestion(QUESTION_TYPE.year);
  let external: (next: unknown) => void = () => {};
  function Harness() {
    const [current, setCurrent] = useState<unknown>("");
    external = setCurrent;
    return h(YearField as never, {
      question,
      value: current,
      onAnswer: (_qid: string, next: unknown) => {
        sets.push(next);
        setCurrent(next);
      },
    }) as never;
  }
  const root = renderInto(doc, h(Harness as never, {} as never) as never);
  const input = must(root.querySelector("input"), "jaartalveld");
  await typeIn(input, "202");
  assertEquals(inputValue(input), "202");
  external("2019");
  await flushPreact();
  assertEquals(inputValue(input), "2019");
});

Deno.test("preact year field: incomplete local input survives its own controller round-trip", async () => {
  const doc = createPreactDocument();
  const question = makeQuestion(QUESTION_TYPE.year);
  function Harness() {
    const [current, setCurrent] = useState<unknown>("");
    return h(YearField as never, {
      question,
      value: current,
      onAnswer: (_qid: string, next: unknown) => setCurrent(next),
    }) as never;
  }
  const root = renderInto(doc, h(Harness as never, {} as never) as never);
  const input = must(root.querySelector("input"), "jaartalveld");
  await typeIn(input, "202");
  assertEquals(inputValue(input), "202");
});
