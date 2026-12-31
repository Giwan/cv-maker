import type { Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import {
  blurIn,
  checkedOf,
  checkIn,
  clickIn,
  createPreactDocument,
  flushEffects,
  flushPreact,
  focusedInHarness,
  inputValue,
  renderInto,
  selectIn,
  typeIn,
} from "./preact-harness.ts";
import { GroupField } from "../src/ui-preact/fields/group-field.tsx";
import { FieldCard } from "../src/ui-preact/fields/field-card.tsx";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { createSessionController } from "../src/application/session-controller.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { ANSWER_NO, ANSWER_YES } from "../src/constants/answers.ts";
import {
  SCHOOL_ICON_PATH,
  SHORT_TEXT_ICON_PATH,
} from "../src/constants/icons.ts";
import { orEmpty } from "../src/guards.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { defaultQuestions } from "../src/questions.ts";
import { groupStepIndex } from "../src/ui-preact/wizard-state.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";
import { resolvedQuestion } from "./question-fixtures.ts";

const CHILDREN = [
  { qid: "functie", type: "text", label: "Functie" },
  { qid: "werkgever", type: "text", label: "Werkgever" },
];

function makeGroupQuestion(
  extra: Record<string, unknown> = {},
): ResolvedQuestion {
  return resolvedQuestion({
    qid: "werk",
    type: QUESTION_TYPE.group,
    label: "Werkervaring",
    questions: CHILDREN.map((child) => ({ ...child })),
    ...extra,
  } as Question);
}

function must(element: Element | null, what = "element"): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function build(value: unknown, extra: Record<string, unknown> = {}) {
  const doc = createPreactDocument();
  const sets: unknown[] = [];
  const question = makeGroupQuestion(extra);
  function Harness() {
    const [current, setCurrent] = useState<unknown>(value);
    return h(GroupField as never, {
      question,
      value: current,
      onAnswer: (_qid: string, next: unknown) => {
        sets.push(next);
        setCurrent(next);
      },
    }) as never;
  }
  const root = renderInto(doc, h(Harness as never, {} as never) as never);
  return { root, sets, question };
}

function instances(root: Element): Element[] {
  return [...root.querySelectorAll(".group-instance")] as Element[];
}

function addButton(root: Element): Element | null {
  return root.querySelector(".group-add");
}

function removeButton(block: Element): Element {
  return must(
    block.querySelector(".group-instance-head button"),
    "verwijderknop",
  );
}

function dialog(root: Element): Element | null {
  return root.querySelector(".dialog");
}

function dialogConfirmButton(root: Element): Element {
  return must(root.querySelector(".dialog .filled-button"), "bevestigknop");
}

function dialogCancelButton(root: Element): Element {
  return must(root.querySelector(".dialog .text-button"), "annuleerknop");
}

function inputIn(block: Element, id: string): Element {
  return must(block.querySelector(`#${id}`), `genest veld ${id}`);
}

Deno.test("preact group field: empty value renders no instances and one add button with default label", () => {
  const { root } = build(null);
  assertEquals(instances(root).length, 0);
  assertEquals(
    must(addButton(root), "toevoegknop").textContent.includes("Toevoegen"),
    true,
  );
});

Deno.test("preact group field: card for a group has role group and aria-labelledby", () => {
  const doc = createPreactDocument();
  const question = makeGroupQuestion();
  const root = renderInto(
    doc,
    h(FieldCard as never, { question, filled: false }, [
      h(GroupField as never, { question, value: null, onAnswer: () => {} }),
    ]) as never,
  );
  const card = must(root.querySelector(".card"), "groepkaart");
  assertEquals(card.getAttribute("role"), "group");
  assertEquals(card.getAttribute("aria-labelledby"), "titel-werk");
  assertEquals(card.getAttribute("data-qid"), "werk");
});

Deno.test("preact group field: the section title stays accessible without duplicate visible chrome", () => {
  const doc = createPreactDocument();
  const question = makeGroupQuestion();
  const root = renderInto(
    doc,
    h(FieldCard as never, { question, filled: false }, [
      h(GroupField as never, { question, value: null, onAnswer: () => {} }),
    ]) as never,
  );
  const card = must(root.querySelector(".card"), "groepkaart");
  const title = must(card.querySelector("#titel-werk"), "groeps titel");

  assert(title.classList.contains("visually-hidden"));
  assert(card.querySelector(".card-head") === null);
  assert(card.querySelector(".listen-button") === null);
  assert(card.querySelector(".check") === null);
});

Deno.test("preact group field: entries render instance titles and scoped child input ids", () => {
  const { root } = build([
    { functie: "Bakker", werkgever: "Bakkerij" },
    { functie: "Slager" },
  ]);
  const blocks = instances(root);
  assertEquals(blocks.length, 2);
  assertEquals(
    blocks[0].querySelector(".group-instance-title")?.textContent,
    "Werkervaring 1",
  );
  assertEquals(
    blocks[1].querySelector(".group-instance-title")?.textContent,
    "Werkervaring 2",
  );
  const first = inputIn(blocks[0], "veld-werk-0-functie");
  assertEquals(inputValue(first), "Bakker");
  const second = inputIn(blocks[1], "veld-werk-1-functie");
  assertEquals(inputValue(second), "Slager");
});

Deno.test("preact group field: child labels stay visible while help follows the control without extra chrome", () => {
  const { root } = build([{ functie: "Bakker" }], {
    questions: [
      {
        qid: "functie",
        type: QUESTION_TYPE.text,
        label: "Functie",
        help: "Voer je functie in.",
      },
      { qid: "werkgever", type: QUESTION_TYPE.text, label: "Werkgever" },
    ],
  });
  const input = inputIn(instances(root)[0], "veld-werk-0-functie");
  const card = must(input.closest(".card"), "kindkaart");
  const title = must(card.querySelector(".card-title"), "kindtitel");
  const children = [...card.children];

  assertEquals(title.textContent, "Functie");
  assertEquals(title.classList.contains("visually-hidden"), false);
  assert(card.querySelector(".listen-button") === null);
  assert(card.querySelector(".check") === null);
  assertEquals(children.length, 3);
  assert(children[1].classList.contains("field"));
  assert(children[2].classList.contains("card-help"));
  assertEquals(children[2].textContent, "Voer je functie in.");
  assertEquals(children[2].getAttribute("id"), "veld-werk-0-functie-help");
  assertEquals(
    input.getAttribute("aria-describedby"),
    "veld-werk-0-functie-help",
  );
});

Deno.test("preact group field: remove buttons carry a dutch aria-label with the instance number", () => {
  const { root } = build([{ functie: "Bakker" }]);
  assertEquals(
    removeButton(instances(root)[0]).getAttribute("aria-label"),
    "Werkervaring 1 verwijderen",
  );
});

Deno.test("preact group field: add click reports a copy of the entries plus one empty object and re-renders", async () => {
  const original = [{ functie: "Bakker" }];
  const { root, sets } = build(original);
  await clickIn(addButton(root));
  assertEquals(sets.length, 1);
  assertEquals(sets[0], [{ functie: "Bakker" }, {}]);
  assert((sets[0] as unknown[]) !== original);
  assertEquals(instances(root).length, 2);
});

Deno.test("preact group field: focus moves into the first input of the new instance after add", async () => {
  const { root } = build([{ functie: "Bakker" }]);
  await clickIn(addButton(root));
  await flushEffects();
  assertEquals(focusedInHarness()?.getAttribute("id"), "veld-werk-1-functie");
});

Deno.test("preact group field: typing in a child input writes into the nested entry under the child qid", async () => {
  const { root, sets } = build([{}]);
  const input = inputIn(instances(root)[0], "veld-werk-0-werkgever");
  await typeIn(input, "Bakkerij de Brood");
  assertEquals(sets, [[{ werkgever: "Bakkerij de Brood" }]]);
});

Deno.test("preact group field: typing copies the answer array instead of mutating it in place", async () => {
  const original: Record<string, unknown>[] = [{}];
  const { root, sets } = build(original);
  const input = inputIn(instances(root)[0], "veld-werk-0-functie");
  await typeIn(input, "Bakker");
  assert((sets[0] as unknown[]) !== original);
  assertEquals(original, [{}]);
});

Deno.test("preact group field: clearing the only filled child reports null and keeps the row visible", async () => {
  const { root, sets } = build([{ functie: "Bakker" }]);
  const input = inputIn(instances(root)[0], "veld-werk-0-functie");
  await typeIn(input, "");
  assertEquals(sets, [null]);
  await flushPreact();
  assertEquals(instances(root).length, 1);
  assertEquals(
    inputValue(inputIn(instances(root)[0], "veld-werk-0-functie")),
    "",
  );
});

Deno.test("preact group field: empty entries in the middle of the list are kept in the report", async () => {
  const { root, sets } = build([{ functie: "Bakker" }, {}]);
  const input = inputIn(instances(root)[1], "veld-werk-1-werkgever");
  await typeIn(input, "Slagerij");
  assertEquals(sets, [
    [{ functie: "Bakker" }, { werkgever: "Slagerij" }],
  ]);
});

Deno.test("preact group field: removing an empty instance needs no confirmation and shows no dialog", async () => {
  const { root, sets } = build([{ functie: "Bakker" }, {}]);
  await clickIn(removeButton(instances(root)[1]));
  assertEquals(dialog(root), null);
  assertEquals(sets, [[{ functie: "Bakker" }]]);
  assertEquals(instances(root).length, 1);
});

Deno.test("preact group field: removing a filled instance asks for confirmation before anything changes", async () => {
  const { root, sets } = build([{ functie: "Bakker" }]);
  await clickIn(removeButton(instances(root)[0]));
  assertEquals(sets, []);
  assertEquals(instances(root).length, 1);
  const box = must(dialog(root), "bevestigingsdialoog");
  assertEquals(
    box.querySelector(".dialog__title")?.textContent,
    "Werkervaring 1 verwijderen?",
  );
  assertEquals(
    box.querySelector(".dialog__message")?.textContent,
    "De gegevens die je hier invulde, gaan verloren. Dat kun je niet terugdraaien.",
  );
  assertEquals(
    dialogConfirmButton(root).textContent.includes("Verwijderen"),
    true,
  );
  assertEquals(
    dialogCancelButton(root).textContent.includes("Annuleren"),
    true,
  );
});

Deno.test("preact group field: confirming the removal splices the entry, re-renders and reports null when empty", async () => {
  const { root, sets } = build([{ functie: "Bakker" }]);
  await clickIn(removeButton(instances(root)[0]));
  await clickIn(dialogConfirmButton(root));
  assertEquals(sets, [null]);
  assertEquals(instances(root).length, 0);
  assertEquals(dialog(root), null);
});

Deno.test("preact group field: after removing the last entry focus lands on the add button", async () => {
  const { root } = build([{ functie: "Bakker" }]);
  await clickIn(removeButton(instances(root)[0]));
  await clickIn(dialogConfirmButton(root));
  await flushEffects();
  assertEquals(
    focusedInHarness()?.getAttribute("class"),
    "text-button group-add",
  );
});

Deno.test("preact group field: cancelling the removal keeps the entry and returns focus to its remove button", async () => {
  const { root, sets } = build([{ functie: "Bakker" }]);
  await clickIn(removeButton(instances(root)[0]));
  await clickIn(dialogCancelButton(root));
  assertEquals(sets, []);
  assertEquals(instances(root).length, 1);
  assertEquals(dialog(root), null);
  await flushEffects();
  assertEquals(
    focusedInHarness()?.getAttribute("aria-label"),
    "Werkervaring 1 verwijderen",
  );
});

Deno.test("preact group field: removing one of several entries keeps the others in the report", async () => {
  const { root, sets } = build([
    { functie: "Bakker" },
    { functie: "Slager" },
  ]);
  await clickIn(removeButton(instances(root)[0]));
  await clickIn(dialogConfirmButton(root));
  assertEquals(sets, [[{ functie: "Slager" }]]);
  assertEquals(instances(root).length, 1);
  assertEquals(
    instances(root)[0].querySelector(".group-instance-title")?.textContent,
    "Werkervaring 1",
  );
  assertEquals(
    inputValue(inputIn(instances(root)[0], "veld-werk-0-functie")),
    "Slager",
  );
});

Deno.test("preact group field: max entries hides the add button, default max is ten", () => {
  const full = build(Array.from({ length: 10 }, () => ({})));
  assertEquals(full.root.querySelector(".group-add"), null);
  const capped = build([{}, {}], { max: 2 });
  assertEquals(capped.root.querySelector(".group-add"), null);
  const open = build([{}], { max: 2 });
  assert(open.root.querySelector(".group-add"));
});

Deno.test("preact group field: custom addLabel replaces the default button text", () => {
  const { root } = build(null, { addLabel: "Nog een baan" });
  assertEquals(
    must(addButton(root), "toevoegknop").textContent.includes("Nog een baan"),
    true,
  );
});

Deno.test("preact group field: instance blocks carry the column count as a custom property", () => {
  const { root } = build([{}], { columns: 3 });
  const block = instances(root)[0];
  const style = (block as unknown as { style: Record<string, string> }).style;
  assertEquals(style["--group-columns"], "3");
});

Deno.test("preact group field: child spans set the card grid column span clamped to the group columns", () => {
  const { root } = build([{}], {
    columns: 3,
    questions: [
      { qid: "naam", type: QUESTION_TYPE.text, label: "Naam", span: 3 },
      {
        qid: "uitgever",
        type: QUESTION_TYPE.text,
        label: "Uitgever",
        span: 2,
      },
      { qid: "jaar", type: QUESTION_TYPE.year, label: "Jaar", span: 1 },
      { qid: "teveel", type: QUESTION_TYPE.text, label: "Teveel", span: 9 },
    ],
  });
  const cards = [
    ...must(instances(root)[0], "instantie").querySelectorAll(".card"),
  ];
  const spans = cards.map(
    (card) =>
      (card as unknown as { style: Record<string, string> }).style[
        "--card-span"
      ] ?? "1",
  );
  assertEquals(spans, ["3", "2", "1", "3"]);
});

Deno.test("preact group field: children sharing a rowGroup render inside one row container", () => {
  const { root } = build([{ functie: "Bakker" }], {
    questions: [
      { qid: "functie", type: QUESTION_TYPE.text, label: "Functie" },
      {
        qid: "diploma",
        type: QUESTION_TYPE.text,
        label: "Diploma",
        rowGroup: "graduation",
      },
      {
        qid: "jaar",
        type: QUESTION_TYPE.text,
        label: "Jaar",
        rowGroup: "graduation",
      },
      { qid: "werkgever", type: QUESTION_TYPE.text, label: "Werkgever" },
    ],
  });
  const rows = must(root.querySelector(".group-rows"), "rijgroep");
  assertEquals(rows.querySelectorAll(".card").length, 2);
  assert(rows.querySelector("#veld-werk-0-diploma"));
  assert(rows.querySelector("#veld-werk-0-jaar"));
  const loose = must(root.querySelector("#veld-werk-0-functie"), "los veld");
  assertEquals(loose.closest(".group-rows"), null);
  const tail = must(root.querySelector("#veld-werk-0-werkgever"), "staartveld");
  assertEquals(tail.closest(".group-rows"), null);
});

Deno.test("preact group field: only consecutive children with the same rowGroup share a row container", () => {
  const { root } = build([{}], {
    questions: [
      {
        qid: "eerste",
        type: QUESTION_TYPE.text,
        label: "Eerste",
        rowGroup: "paar",
      },
      { qid: "midden", type: QUESTION_TYPE.text, label: "Midden" },
      {
        qid: "laatste",
        type: QUESTION_TYPE.text,
        label: "Laatste",
        rowGroup: "paar",
      },
    ],
  });
  assertEquals(root.querySelectorAll(".group-rows").length, 2);
});

Deno.test("preact group field: typing in a row-grouped child writes the entry under the child qid", async () => {
  const { root, sets } = build([{}], {
    questions: [
      {
        qid: "diploma",
        type: QUESTION_TYPE.text,
        label: "Diploma",
        rowGroup: "graduation",
      },
      {
        qid: "jaar",
        type: QUESTION_TYPE.text,
        label: "Jaar",
        rowGroup: "graduation",
      },
    ],
  });
  const rows = must(root.querySelector(".group-rows"), "rijgroep");
  await typeIn(inputIn(rows, "veld-werk-0-jaar"), "2024");
  assertEquals(sets, [[{ jaar: "2024" }]]);
});

function megaGroup(): ResolvedQuestion {
  const raw = {
    qid: "pakket",
    type: QUESTION_TYPE.group,
    label: "Pakket",
    questions: [
      { qid: "tekst", type: "text", label: "Tekst" },
      { qid: "notities", type: "textarea", label: "Notities" },
      { qid: "jaar", type: "year", label: "Jaar" },
      { qid: "datum", type: "date", label: "Datum" },
      { qid: "keuze", type: "radio", label: "Keuze", options: ["Ja", "Nee"] },
      { qid: "lijst", type: "select", label: "Lijst", options: ["A", "B"] },
      {
        qid: "score",
        type: "rating",
        label: "Score",
        options: ["Eén", "Twee"],
      },
      { qid: "vinkjes", type: "picklist", label: "Vinkjes", options: ["X"] },
      { qid: "periode", type: "period", label: "Periode" },
    ],
  } as Question;
  return resolvedQuestion(raw);
}

Deno.test("preact group field: all nine migrated field types dispatch inside entries with scoped ids", () => {
  const doc = createPreactDocument();
  const question = megaGroup();
  const root = renderInto(
    doc,
    h(GroupField as never, {
      question,
      value: [{}],
      onAnswer: () => {},
    }) as never,
  );
  const block = must(root.querySelector(".group-instance"), "instantie");
  const expectedIds = [
    "veld-pakket-0-tekst",
    "veld-pakket-0-notities",
    "veld-pakket-0-jaar",
    "veld-pakket-0-datum",
    "radio-pakket-0-keuze-Ja",
    "veld-pakket-0-lijst",
    "rating-pakket-0-score-0",
    "pick-pakket-0-vinkjes-X",
    "periode-pakket-0-periode-van-jaar",
  ];
  for (const id of expectedIds) {
    assert(
      block.querySelector(`#${id}`),
      `genest veld met id ${id} ontbreekt`,
    );
  }
});

Deno.test("preact group field: a period child hides its duplicate visible title but keeps its accessible name", () => {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(GroupField as never, {
      question: megaGroup(),
      value: [{}],
      onAnswer: () => {},
    }) as never,
  );
  const periodInput = must(
    root.querySelector("#periode-pakket-0-periode-van-jaar"),
    "periodeveld",
  );
  const periodCard = must(periodInput.closest(".card"), "periodekaart");
  const periodTitle = must(
    periodCard.querySelector(".card-title"),
    "periodetitel",
  );
  const textCard = must(
    root.querySelector("#veld-pakket-0-tekst")?.closest(".card") ?? null,
    "tekstkaart",
  );

  assert(periodTitle.classList.contains("visually-hidden"));
  assertEquals(periodTitle.textContent, "Periode");
  assertEquals(
    must(textCard.querySelector(".card-title"), "teksttitel").classList
      .contains("visually-hidden"),
    false,
  );
});

Deno.test("preact group field: nested typing in choice and period children writes structured values", async () => {
  const doc = createPreactDocument();
  const sets: unknown[] = [];
  const question = megaGroup();
  function Harness() {
    const [current, setCurrent] = useState<unknown>([{}]);
    return h(GroupField as never, {
      question,
      value: current,
      onAnswer: (_qid: string, next: unknown) => {
        sets.push(next);
        setCurrent(next);
      },
    }) as never;
  }
  const root = renderInto(doc, h(Harness as never, {} as never) as never);
  const radio = must(root.querySelector("#radio-pakket-0-keuze-Ja"), "radio");
  await checkIn(radio, true);
  const van = must(
    root.querySelector("#periode-pakket-0-periode-van-jaar"),
    "van",
  );
  await typeIn(van, "2020");
  const vanMaand = must(
    root.querySelector("#periode-pakket-0-periode-van-maand"),
    "van-maand",
  );
  await selectIn(vanMaand, "06");
  assertEquals(sets[0], [{ keuze: "Ja" }]);
  const last = sets[sets.length - 1] as Record<string, unknown>[];
  assertEquals(last[0].periode, { van: "2020-06", tot: "" });
  assertEquals(last[0].keuze, "Ja");
});

Deno.test("preact group field: a partial nested year keeps its text while a sibling field is edited", async () => {
  const doc = createPreactDocument();
  const sets: unknown[] = [];
  const question = megaGroup();
  function Harness() {
    const [current, setCurrent] = useState<unknown>([{}]);
    return h(GroupField as never, {
      question,
      value: current,
      onAnswer: (_qid: string, next: unknown) => {
        sets.push(next);
        setCurrent(next);
      },
    }) as never;
  }
  const root = renderInto(doc, h(Harness as never, {} as never) as never);
  const year = must(root.querySelector("#veld-pakket-0-jaar"), "jaarveld");
  await typeIn(year, "202");
  assertEquals(inputValue(year), "202");
  assertEquals(sets, [null]);
  const text = must(root.querySelector("#veld-pakket-0-tekst"), "tekstveld");
  await typeIn(text, "Bakker");
  assertEquals(inputValue(year), "202");
  assertEquals(sets[sets.length - 1], [{ tekst: "Bakker" }]);
  await typeIn(year, "2024");
  assertEquals(sets[sets.length - 1], [{ tekst: "Bakker", jaar: "2024" }]);
});

function renderSlice(targetStep?: number) {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "parity-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  controller.goToStep(targetStep ?? groupStepIndex(questions));
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(Wizard as never, { controller }) as never,
  );
  return { controller, root };
}

function workCard(root: Element): Element {
  return must(root.querySelector('[data-qid="work"]'), "werkervaringkaart");
}

Deno.test("preact wizard slice: renders the real work step with an empty group and the custom add label", async () => {
  const { root } = renderSlice();
  await flushEffects();
  const card = workCard(root);
  assertEquals(card.getAttribute("role"), "group");
  assertEquals(card.getAttribute("aria-labelledby"), "titel-work");
  assertEquals(card.querySelectorAll(".group-instance").length, 0);
  const add = must(card.querySelector(".group-add"), "toevoegknop");
  assertEquals(add.textContent.includes("Werkervaring toevoegen"), true);
});

Deno.test("preact wizard slice: adding an entry focuses the first nested field and stores an empty entry", async () => {
  const { controller, root } = renderSlice();
  await flushEffects();
  await clickIn(workCard(root).querySelector(".group-add"));
  await flushEffects();
  assertEquals(focusedInHarness()?.getAttribute("id"), "veld-work-0-position");
  assertEquals(controller.snapshot().concept?.answers.work, [{}]);
  assertEquals(
    workCard(root).querySelector(".group-instance-title")?.textContent,
    "Werkervaring 1",
  );
});

Deno.test("preact wizard slice: group instance and child headings keep their parent order", async () => {
  const { root } = renderSlice();
  await flushEffects();
  await clickIn(workCard(root).querySelector(".group-add"));
  await flushEffects();
  const card = workCard(root);
  const outerTitle = must(card.querySelector(".card-title"), "groeps titel");
  const instanceTitle = must(
    card.querySelector(".group-instance-title"),
    "instantietitel",
  );
  const childTitles = [...card.querySelectorAll(".group-instance .card-title")];

  assertEquals(outerTitle.tagName.toLowerCase(), "h2");
  assertEquals(instanceTitle.tagName.toLowerCase(), "h2");
  assert(childTitles.length > 0);
  for (const title of childTitles) {
    assertEquals(title.tagName.toLowerCase(), "h3");
  }
});

Deno.test("preact wizard slice: one keystroke in a nested child raises the revision exactly once", async () => {
  const { controller, root } = renderSlice();
  await flushEffects();
  await clickIn(workCard(root).querySelector(".group-add"));
  await flushEffects();
  const before = controller.snapshot().revision;
  const input = must(
    workCard(root).querySelector("#veld-work-0-position"),
    "functieveld",
  );
  await typeIn(input, "B");
  assertEquals(controller.snapshot().revision, before + 1);
  assertEquals(controller.snapshot().concept?.answers.work, [{
    position: "B",
  }]);
});

Deno.test("preact wizard slice: nested period typing writes the structured period answer inside the entry", async () => {
  const { controller, root } = renderSlice();
  await flushEffects();
  await clickIn(workCard(root).querySelector(".group-add"));
  await flushEffects();
  const van = must(
    workCard(root).querySelector("#periode-work-0-period-van-jaar"),
    "van-veld",
  );
  assertEquals(
    van.getAttribute("aria-labelledby"),
    "titel-work-0-period periode-work-0-period-van-label periode-work-0-period-van-jaar-label",
  );
  await typeIn(van, "2020");
  const entries = controller.snapshot().concept?.answers.work as Record<
    string,
    unknown
  >[];
  assertEquals(entries[0].period, { van: "2020", tot: "" });
});

Deno.test("preact wizard slice: two entries typed then removing the first keeps the answer structure correct", async () => {
  const { controller, root } = renderSlice();
  await flushEffects();
  await clickIn(workCard(root).querySelector(".group-add"));
  await flushEffects();
  await typeIn(
    must(workCard(root).querySelector("#veld-work-0-position"), "functie een"),
    "Bakker",
  );
  await clickIn(workCard(root).querySelector(".group-add"));
  await flushEffects();
  await typeIn(
    must(workCard(root).querySelector("#veld-work-1-position"), "functie twee"),
    "Slager",
  );
  assertEquals(controller.snapshot().concept?.answers.work, [
    { position: "Bakker" },
    { position: "Slager" },
  ]);
  const firstRemove = must(
    workCard(root).querySelector(".group-instance-head button"),
    "verwijderknop",
  );
  assertEquals(
    firstRemove.getAttribute("aria-label"),
    "Werkervaring 1 verwijderen",
  );
  await clickIn(firstRemove);
  await clickIn(must(
    workCard(root).querySelector(".dialog .filled-button"),
    "bevestigknop",
  ));
  await flushEffects();
  assertEquals(controller.snapshot().concept?.answers.work, [
    { position: "Slager" },
  ]);
  assertEquals(
    workCard(root).querySelectorAll(".group-instance").length,
    1,
  );
  assertEquals(
    inputValue(must(
      workCard(root).querySelector("#veld-work-0-position"),
      "overgebleven functie",
    )),
    "Slager",
  );
});

Deno.test("preact wizard slice: removing the only entry removes the answer and focuses the add button", async () => {
  const { controller, root } = renderSlice();
  await flushEffects();
  await clickIn(workCard(root).querySelector(".group-add"));
  await flushEffects();
  await typeIn(
    must(workCard(root).querySelector("#veld-work-0-position"), "functie"),
    "Bakker",
  );
  await clickIn(
    must(
      workCard(root).querySelector(".group-instance-head button"),
      "verwijderknop",
    ),
  );
  await clickIn(
    must(
      workCard(root).querySelector(".dialog .filled-button"),
      "bevestigknop",
    ),
  );
  await flushEffects();
  assertEquals(controller.snapshot().concept?.answers.work, undefined);
  assertEquals(workCard(root).querySelectorAll(".group-instance").length, 0);
  assertEquals(
    focusedInHarness()?.getAttribute("class"),
    "text-button group-add",
  );
});

Deno.test("preact wizard slice: a partial graduation year stays visible without an error and is only saved once valid", async () => {
  const educationStep = 3;
  const { controller, root } = renderSlice(educationStep);
  await flushEffects();
  const card = must(
    root.querySelector('[data-qid="education"]'),
    "opleidingkaart",
  );
  await clickIn(card.querySelector(".group-add"));
  await flushEffects();
  const year = must(
    card.querySelector("#veld-education-0-year"),
    "afstudeerjaarveld",
  );
  await typeIn(year, "202");
  assertEquals(inputValue(year), "202");
  assertEquals(card.querySelector(".field-error"), null);
  assertEquals(controller.snapshot().concept?.answers.education, undefined);
  await blurIn(year);
  assertEquals(inputValue(year), "202");
  assert(card.querySelector(".field-error"));
  assertEquals(controller.snapshot().concept?.answers.education, undefined);
  await typeIn(year, "2024");
  assertEquals(card.querySelector(".field-error"), null);
  assertEquals(controller.snapshot().concept?.answers.education, [
    { year: "2024" },
  ]);
});

Deno.test("preact wizard slice: the harness-critical name input stays the first text input", async () => {
  const { root } = renderSlice(0);
  await flushEffects();
  const first = must(
    root.querySelector('input[type="text"]'),
    "eerste tekstveld",
  );
  assertEquals(first.getAttribute("id"), "veld-basics-name");
});

Deno.test("preact wizard slice: education group leads with course of study in a single column", () => {
  const questions = defaultQuestions();
  const group = questions.steps[3].questions[0];
  assertEquals(group.qid, "education");
  assertEquals(group.columns, 1);
  assertEquals(
    orEmpty(group.questions).map((child) => child.qid),
    ["studyType", "institution", "diploma", "year"],
  );
});

Deno.test("preact wizard slice: education entries render graduation rows with a yes/no switch", async () => {
  const educationStep = 3;
  const { controller, root } = renderSlice(educationStep);
  await flushEffects();
  const card = must(
    root.querySelector('[data-qid="education"]'),
    "educationkaart",
  );
  await clickIn(card.querySelector(".group-add"));
  await flushEffects();

  const instance = must(card.querySelector(".group-instance"), "instantie");
  const style = (instance as unknown as { style: Record<string, string> })
    .style;
  assertEquals(style["--group-columns"], "1");
  assertEquals(
    must(instance.querySelector("input"), "eerste veld").getAttribute("id"),
    "veld-education-0-studyType",
  );

  const rows = must(instance.querySelector(".group-rows"), "rijgroep");
  const diploma = must(
    rows.querySelector('input[type="checkbox"]'),
    "diplomaschakelaar",
  );
  assertEquals(diploma.getAttribute("id"), "veld-education-0-diploma");
  assertEquals(checkedOf(diploma), false);
  must(rows.querySelector("#veld-education-0-year"), "jaarveld");

  await checkIn(diploma, true);
  assertEquals(controller.snapshot().concept?.answers.education, [
    { diploma: ANSWER_YES },
  ]);
  await checkIn(diploma, false);
  assertEquals(controller.snapshot().concept?.answers.education, [
    { diploma: ANSWER_NO },
  ]);
});

Deno.test("preact wizard slice: the diploma row shows the school icon and text fields keep their type icon", async () => {
  const educationStep = 3;
  const { root } = renderSlice(educationStep);
  await flushEffects();
  const card = must(
    root.querySelector('[data-qid="education"]'),
    "educationkaart",
  );
  await clickIn(card.querySelector(".group-add"));
  await flushEffects();

  const rows = must(card.querySelector(".group-rows"), "rijgroep");
  assertEquals(
    must(rows.querySelector(".card-type-icon path"), "diploma-icoon")
      .getAttribute("d"),
    SCHOOL_ICON_PATH,
  );
  const studyInput = must(
    card.querySelector("#veld-education-0-studyType"),
    "studieveld",
  );
  const studyCard = must(studyInput.closest(".card"), "studiekaart");
  assertEquals(
    must(studyCard.querySelector(".card-type-icon path"), "studie-icoon")
      .getAttribute("d"),
    SHORT_TEXT_ICON_PATH,
  );
});

Deno.test("preact wizard slice: the graduation year hides while the diploma answer is no", async () => {
  const educationStep = 3;
  const { controller, root } = renderSlice(educationStep);
  await flushEffects();
  const card = must(
    root.querySelector('[data-qid="education"]'),
    "educationkaart",
  );
  await clickIn(card.querySelector(".group-add"));
  await flushEffects();

  const yearInput = () => card.querySelector("#veld-education-0-year");
  const diploma = must(
    card.querySelector("#veld-education-0-diploma"),
    "diplomaschakelaar",
  );
  assert(yearInput());

  await typeIn(must(yearInput(), "jaarveld"), "2011");
  await checkIn(diploma, false);
  assertEquals(yearInput(), null);
  assertEquals(controller.snapshot().concept?.answers.education, [
    { year: "2011", diploma: ANSWER_NO },
  ]);

  await checkIn(diploma, true);
  assertEquals(inputValue(must(yearInput(), "jaarveld")), "2011");
});

Deno.test("preact wizard slice: language level renders as a select dropdown, not rating radios", async () => {
  const skillsStep = 4;
  const { root } = renderSlice(skillsStep);
  await flushEffects();
  const card = must(
    root.querySelector('[data-qid="languages"]'),
    "languageskaart",
  );
  await clickIn(card.querySelector(".group-add"));
  await flushEffects();

  const levelSelect = must(
    card.querySelector("#veld-languages-0-level"),
    "level select element",
  );
  assertEquals(levelSelect.tagName.toLowerCase(), "select");

  const ratingRadios = card.querySelectorAll('input[type="radio"]');
  assertEquals(ratingRadios.length, 0);
});
