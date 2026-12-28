import type { Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import {
  checkedOf,
  checkIn,
  createPreactDocument,
  disabledOf,
  flushPreact,
  inputValue,
  renderInto,
  selectIn,
  typeIn,
} from "./preact-harness.ts";
import { DateField } from "../src/ui-preact/fields/date-field.tsx";
import { PeriodField } from "../src/ui-preact/fields/period-field.tsx";
import { YearField } from "../src/ui-preact/fields/year-field.tsx";
import type { AnswerFieldProps } from "../src/types/ui/fields.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";
import type { Locale } from "../src/types/locale.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { UI_CLASS } from "../src/constants/ui.ts";
import { PRESENT } from "../src/constants/answers.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";

type FieldComponent = (props: AnswerFieldProps) => Element;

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
  locale: Locale = DUTCH_LOCALE,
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
  const root = renderInto(
    doc,
    h(Harness as never, {} as never) as never,
    locale,
  );
  const setExternal = async (next: unknown) => {
    external(next);
    await flushPreact();
  };
  return { root, sets, question, setExternal };
}

function periodBuild(
  value: unknown,
  locale: Locale = DUTCH_LOCALE,
) {
  return build(PeriodField as never, QUESTION_TYPE.period, value, {}, locale);
}

function must(element: Element | null, what = "element"): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function endpoint(root: Element, side: "van" | "tot") {
  return {
    maand: must(
      root.querySelector(`[id$="-${side}-maand"]`),
      `${side}-maand-veld`,
    ),
    jaar: must(
      root.querySelector(`[id$="-${side}-jaar"]`),
      `${side}-jaar-veld`,
    ),
  };
}

function parts(root: Element) {
  return {
    van: endpoint(root, "van"),
    tot: endpoint(root, "tot"),
    heden: must(root.querySelector('[id$="-heden"]'), "heden-vak"),
  };
}

function row(root: Element, side: "van" | "tot"): Element {
  return must(
    endpoint(root, side).maand.closest(".period-endpoint"),
    `${side}-rij`,
  );
}

function announcement(root: Element): string {
  return must(root.querySelector('[role="status"]'), "status").textContent;
}

Deno.test("preact period field: empty value renders empty month selects and year inputs and an unchecked heden box", () => {
  const { root } = periodBuild(null);
  const group = must(root.querySelector('[role="group"]'), "groep");
  assertEquals(group.getAttribute("class"), "period");
  assertEquals(group.getAttribute("aria-labelledby"), "titel-test-vraag");
  const { van, tot, heden } = parts(root);
  assertEquals(van.maand.tagName.toLowerCase(), "select");
  assertEquals(tot.maand.tagName.toLowerCase(), "select");
  assertEquals(van.jaar.getAttribute("type"), "text");
  assertEquals(tot.jaar.getAttribute("type"), "text");
  assertEquals(inputValue(van.maand), "");
  assertEquals(inputValue(van.jaar), "");
  assertEquals(inputValue(tot.maand), "");
  assertEquals(inputValue(tot.jaar), "");
  assertEquals(checkedOf(heden), false);
  assertEquals(disabledOf(tot.maand), false);
  assertEquals(disabledOf(tot.jaar), false);
  assertEquals(heden.getAttribute("tabindex"), "0");
});

Deno.test("preact period field: month selects use the shared control inside their measured labels", () => {
  const { root } = periodBuild(null);
  const { van, tot } = parts(root);

  for (const month of [van.maand, tot.maand]) {
    assertEquals(
      month.parentElement?.getAttribute("class"),
      UI_CLASS.selectControl,
    );
    assertEquals(
      must(month.closest(".period-month"), "maandlabel").getAttribute("class"),
      "field period-month",
    );
  }
});

Deno.test("preact period field: ids share the periode-slug base and aria labels combine card title and field labels", () => {
  const { root } = periodBuild(null);
  const { van, tot, heden } = parts(root);
  assertEquals(van.maand.getAttribute("id"), "periode-test-vraag-van-maand");
  assertEquals(van.jaar.getAttribute("id"), "periode-test-vraag-van-jaar");
  assertEquals(
    van.maand.getAttribute("aria-labelledby"),
    "titel-test-vraag periode-test-vraag-van-label periode-test-vraag-van-maand-label",
  );
  assertEquals(
    tot.jaar.getAttribute("aria-labelledby"),
    "titel-test-vraag periode-test-vraag-tot-label periode-test-vraag-tot-jaar-label",
  );
  assertEquals(
    heden.getAttribute("aria-labelledby"),
    "titel-test-vraag periode-test-vraag-heden-label",
  );
});

Deno.test("preact period field: stored year, month and full-date values split into month select and year input", () => {
  const { root } = periodBuild({
    van: "2019",
    tot: "2024-05-12",
  });
  const { van, tot } = parts(root);
  assertEquals(inputValue(van.jaar), "2019");
  assertEquals(inputValue(van.maand), "");
  assertEquals(inputValue(tot.jaar), "2024");
  assertEquals(inputValue(tot.maand), "05");
});

Deno.test("preact period field: heden sentinel checks the box, blanks and disables the tot inputs", () => {
  const { root } = periodBuild({ van: "2019-03", tot: PRESENT });
  const { tot, heden } = parts(root);
  assertEquals(checkedOf(heden), true);
  assertEquals(inputValue(tot.maand), "");
  assertEquals(inputValue(tot.jaar), "");
  assertEquals(disabledOf(tot.maand), true);
  assertEquals(disabledOf(tot.jaar), true);
});

Deno.test("preact period field: typing the van year reports an object with empty tot", async () => {
  const { root, sets } = periodBuild(null);
  const { van } = parts(root);
  await typeIn(van.jaar, "2020");
  assertEquals(sets, [{ van: "2020", tot: "" }]);
});

Deno.test("preact period field: picking a month joins the year into a YYYY-MM report", async () => {
  const { root, sets } = periodBuild(null);
  const { van } = parts(root);
  await typeIn(van.jaar, "2020");
  await selectIn(van.maand, "06");
  assertEquals(sets[1], { van: "2020-06", tot: "" });
});

Deno.test("preact period field: non-digit characters are stripped from the year input", async () => {
  const { root, sets } = periodBuild(null);
  const { van } = parts(root);
  await typeIn(van.jaar, "20a6");
  assertEquals(inputValue(parts(root).van.jaar), "206");
  assertEquals(sets, [null]);
});

Deno.test("preact period field: checking heden reports the heden sentinel as tot and disables tot", async () => {
  const { root, sets } = periodBuild(null);
  const { van, heden } = parts(root);
  await typeIn(van.jaar, "2020");
  await selectIn(van.maand, "06");
  await checkIn(heden, true);
  assertEquals(sets[2], { van: "2020-06", tot: PRESENT });
  assertEquals(disabledOf(parts(root).tot.maand), true);
  assertEquals(disabledOf(parts(root).tot.jaar), true);
});

Deno.test("preact period field: clearing the van year after typing reports null", async () => {
  const { root, sets } = periodBuild(null);
  const { van } = parts(root);
  await typeIn(van.jaar, "2020");
  await typeIn(van.jaar, "");
  assertEquals(sets[1], null);
});

Deno.test("preact period field: heden without van reports null instead of an inconsistent object (defect fix)", async () => {
  const { root, sets } = periodBuild(null);
  const { heden } = parts(root);
  await checkIn(heden, true);
  assertEquals(sets, [null]);
  assertEquals(checkedOf(parts(root).heden), true);
});

Deno.test("preact period field: tot without van reports null but keeps the typed year visible (defect fix)", async () => {
  const { root, sets } = periodBuild(null);
  const { tot } = parts(root);
  await typeIn(tot.jaar, "2021");
  assertEquals(sets, [null]);
  assertEquals(inputValue(parts(root).tot.jaar), "2021");
});

Deno.test("preact period field: tot typed before van joins the report once van is filled", async () => {
  const { root, sets } = periodBuild(null);
  const { van, tot } = parts(root);
  await typeIn(tot.jaar, "2021");
  await selectIn(tot.maand, "06");
  await typeIn(van.jaar, "2020");
  await selectIn(van.maand, "01");
  assertEquals(sets[3], { van: "2020-01", tot: "2021-06" });
});

Deno.test("preact period field: unchecking heden re-enables tot and reports null when both empty", async () => {
  const { root, sets } = periodBuild({ van: "", tot: PRESENT });
  const { tot, heden } = parts(root);
  await checkIn(heden, false);
  assertEquals(disabledOf(tot.maand), false);
  assertEquals(disabledOf(tot.jaar), false);
  assertEquals(sets, [null]);
});

Deno.test("preact period field: typed tot value survives in the disabled inputs while heden is checked", async () => {
  const { root, sets } = periodBuild(null);
  const { van, tot, heden } = parts(root);
  await typeIn(van.jaar, "2020");
  await typeIn(tot.jaar, "2021");
  await checkIn(heden, true);
  assertEquals(inputValue(parts(root).tot.jaar), "2021");
  assertEquals(sets[2], { van: "2020", tot: PRESENT });
});

Deno.test("preact period field: unchecking heden revives the surviving tot value in the report", async () => {
  const { root, sets } = periodBuild(null);
  const { van, tot, heden } = parts(root);
  await typeIn(van.jaar, "2020");
  await typeIn(tot.jaar, "2021");
  await selectIn(tot.maand, "06");
  await checkIn(heden, true);
  await checkIn(parts(root).heden, false);
  assertEquals(sets[4], { van: "2020", tot: "2021-06" });
});

Deno.test("preact period field: visible labels are Van, Tot and Nog bezig (heden)", () => {
  const { root } = periodBuild(null);
  const labels = [...root.querySelectorAll(".period-endpoint .field-label")]
    .map((element) => element.textContent);
  assertEquals(labels, ["Van", "Tot"]);
  assert(root.textContent.includes("Nog bezig (heden)"));
});

Deno.test("preact period field: an externally changed answer resets the local input state", async () => {
  const { root, setExternal } = periodBuild(null);
  const { van } = parts(root);
  await typeIn(van.jaar, "2020");
  await setExternal({ van: "2015-03", tot: PRESENT });
  const next = parts(root);
  assertEquals(inputValue(next.van.jaar), "2015");
  assertEquals(inputValue(next.van.maand), "03");
  assertEquals(checkedOf(next.heden), true);
  assertEquals(disabledOf(next.tot.maand), true);
  assertEquals(disabledOf(next.tot.jaar), true);
});

Deno.test("preact period field: local incomplete editing survives the controller round-trip", async () => {
  const { root, sets } = periodBuild(null);
  const { tot } = parts(root);
  await typeIn(tot.jaar, "202");
  assertEquals(sets, [null]);
  assertEquals(inputValue(parts(root).tot.jaar), "202");
});

Deno.test("preact period field: From, Still working and To rows each have a semantic icon", () => {
  const { root } = periodBuild(null);
  const group = must(root.querySelector('[role="group"]'), "groep");
  const rows = [...group.children];

  assertEquals(rows.length, 3);
  assert(rows[0].classList.contains("period-endpoint"));
  assert(rows[1].classList.contains("period-heden"));
  assert(rows[2].classList.contains("period-endpoint"));
  assertEquals(group.querySelectorAll(".period-row__icon").length, 3);
});

Deno.test("preact period field: a stored present sentinel hides and disables the To row", () => {
  const { root } = periodBuild({ van: "2019-03", tot: PRESENT });

  assertEquals(row(root, "tot").getAttribute("hidden"), "true");
  assertEquals(disabledOf(parts(root).tot.maand), true);
  assertEquals(disabledOf(parts(root).tot.jaar), true);
});

Deno.test("preact period field: hiding To preserves its draft and announces both states in English", async () => {
  const { root } = periodBuild(null, BRITISH_ENGLISH_LOCALE);
  const { van, tot, heden } = parts(root);
  await typeIn(van.jaar, "2020");
  await typeIn(tot.jaar, "2021");

  await checkIn(heden, true);

  assertEquals(row(root, "tot").getAttribute("hidden"), "true");
  assertEquals(disabledOf(parts(root).tot.jaar), true);
  assertEquals(inputValue(parts(root).tot.jaar), "2021");
  assertEquals(announcement(root), "End date hidden. Your answer is kept.");

  await checkIn(parts(root).heden, false);

  assertEquals(row(root, "tot").getAttribute("hidden"), null);
  assertEquals(inputValue(parts(root).tot.jaar), "2021");
  assertEquals(announcement(root), "End date shown again.");
});

Deno.test("preact period field: hiding To announces the Dutch status", async () => {
  const { root } = periodBuild(null);

  await checkIn(parts(root).heden, true);

  assertEquals(
    announcement(root),
    "Einddatum verborgen. Je antwoord blijft bewaard.",
  );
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
