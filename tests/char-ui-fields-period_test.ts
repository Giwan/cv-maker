import type { Element } from "deno-dom";
import {
  asInput,
  checkElement,
  createApiStub,
  createDocument,
  createFieldProbe,
  createGlobals,
  loadBaseUi,
  loadFields,
  makeQuestion,
  must,
  typeValue,
} from "./char-ui-fixtures.ts";
import { assert, assertEquals } from "./assert.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { PRESENT } from "../src/constants/answers.ts";

const doc = createDocument();
const globals = createGlobals(createApiStub());
await loadBaseUi(globals, doc);
await loadFields(globals, doc);

const build = (value: unknown, extra: Record<string, unknown> = {}) => {
  const probe = createFieldProbe(globals);
  const question = makeQuestion(QUESTION_TYPE.period, extra);
  return { probe, question, body: probe.renderInput(question, value) };
};

const parts = (body: Element) => ({
  van: must(body.querySelector('[id$="-van"]'), "van-veld"),
  tot: must(body.querySelector('[id$="-tot"]'), "tot-veld"),
  heden: must(body.querySelector('[id$="-heden"]'), "heden-vak"),
});

Deno.test("period field: empty value renders empty date inputs and an unchecked heden box", () => {
  const { body } = build(null);
  assertEquals(body.getAttribute("role"), "group");
  assertEquals(body.getAttribute("aria-labelledby"), "titel-test-vraag");
  const { van, tot, heden } = parts(body);
  assertEquals(van.getAttribute("type"), "date");
  assertEquals(tot.getAttribute("type"), "date");
  assertEquals(asInput(van).value, "");
  assertEquals(asInput(tot).value, "");
  assertEquals(asInput(heden).checked, false);
  assertEquals(asInput(tot).disabled, false);
  assertEquals(heden.getAttribute("tabindex"), "0");
});

Deno.test("period field: ids share the periode-slug base and aria labels combine card title and field label", () => {
  const { body } = build(null);
  const { van, tot, heden } = parts(body);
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

Deno.test("period field: a bare year is converted to the first of January for the date input", () => {
  const { body } = build({ van: "2019", tot: "2024-05" });
  const { van, tot } = parts(body);
  assertEquals(asInput(van).value, "2019-01-01");
  assertEquals(asInput(tot).value, "2024-05-01");
});

Deno.test("period field: heden sentinel checks the box, blanks and disables the tot input", () => {
  const { body } = build({ van: "2019-01-01", tot: PRESENT });
  const { tot, heden } = parts(body);
  assertEquals(asInput(heden).checked, true);
  assertEquals(asInput(tot).value, "");
  assertEquals(asInput(tot).disabled, true);
});

Deno.test("period field: typing van reports an object with empty tot", () => {
  const { body, probe } = build(null);
  const { van } = parts(body);
  typeValue(van, "2020-06-01");
  assertEquals(probe.sets, [{ van: "2020-06-01", tot: "" }]);
  assertEquals(probe.saves, 1);
});

Deno.test("period field: checking heden reports the heden sentinel as tot", () => {
  const { body, probe } = build(null);
  const { van, heden } = parts(body);
  typeValue(van, "2020-06-01");
  checkElement(heden, true);
  assertEquals(probe.sets[1], { van: "2020-06-01", tot: PRESENT });
  const { tot } = parts(body);
  assertEquals(asInput(tot).disabled, true);
});

Deno.test("period field: current behaviour - van only counts as filled even when tot stays empty", () => {
  const { body, probe } = build(null);
  const { van } = parts(body);
  typeValue(van, "2020-06-01");
  typeValue(van, "");
  assertEquals(probe.sets[1], null);
});

Deno.test("period field: current behaviour - heden without van still stores an object instead of null", () => {
  const { body, probe } = build(null);
  const { heden } = parts(body);
  checkElement(heden, true);
  assertEquals(probe.sets, [{ van: "", tot: PRESENT }]);
});

Deno.test("period field: unchecking heden re-enables tot and reports empty strings as null when both empty", () => {
  const { body, probe } = build({ van: "", tot: PRESENT });
  const { tot, heden } = parts(body);
  checkElement(heden, false);
  assertEquals(asInput(tot).disabled, false);
  assertEquals(probe.sets, [null]);
});

Deno.test("period field: typed tot value survives in the disabled input while heden is checked", () => {
  const { body, probe } = build(null);
  const { van, tot, heden } = parts(body);
  typeValue(van, "2020-06-01");
  typeValue(tot, "2021-06-01");
  checkElement(heden, true);
  assertEquals(asInput(tot).value, "2021-06-01");
  assertEquals(probe.sets[2], { van: "2020-06-01", tot: PRESENT });
});

Deno.test("period field: visible labels are Van, Tot and Nog bezig (heden)", () => {
  const { body } = build(null);
  const labels = [...body.querySelectorAll(".field-label")].map((element) =>
    element.textContent
  );
  assertEquals(labels, ["Van", "Tot"]);
  assert(body.textContent.includes("Nog bezig (heden)"));
});
