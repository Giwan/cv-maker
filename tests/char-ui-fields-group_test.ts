import type { Element } from "deno-dom";
import {
  activeInHarness,
  asInput,
  clickElement,
  createApiStub,
  createDocument,
  createFieldProbe,
  createGlobals,
  loadBaseUi,
  loadFields,
  must,
  typeValue,
} from "./char-ui-fixtures.ts";
import { assert, assertEquals } from "./assert.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";

const doc = createDocument();
const globals = createGlobals(createApiStub());
await loadBaseUi(globals, doc);
await loadFields(globals, doc);

const CHILDREN = [
  { qid: "functie", type: "text", label: "Functie" },
  { qid: "werkgever", type: "text", label: "Werkgever" },
];

const groupQuestion = (extra: Record<string, unknown> = {}) => ({
  qid: "werk",
  type: QUESTION_TYPE.group,
  label: "Werkervaring",
  questions: CHILDREN.map((child) => ({ ...child })),
  ...extra,
});

interface MountedGroup {
  probe: ReturnType<typeof createFieldProbe>;
  current: unknown;
  container: Element;
  addButton: () => Element;
  instances: () => Element[];
}

function mountGroup(
  initial: unknown,
  extra: Record<string, unknown> = {},
): MountedGroup {
  const container = doc.createElement("div");
  doc.body.appendChild(container);
  const mounted: MountedGroup = {
    probe: null as unknown as ReturnType<typeof createFieldProbe>,
    current: initial,
    container,
    addButton: () => must(container.querySelector(".group-add"), "toevoegknop"),
    instances: () =>
      [...container.querySelectorAll(".group-instance")] as Element[],
  };
  const rebuild = () => {
    const question = groupQuestion(extra);
    const body = mounted.probe.renderInput(question, mounted.current);
    const card = mounted.probe.cardShell(question, body);
    (container as unknown as { replaceChildren: (...n: unknown[]) => void })
      .replaceChildren(card);
  };
  mounted.probe = createFieldProbe(globals, {
    render: rebuild,
  });
  const originalSets = mounted.probe.sets;
  const originalPush = originalSets.push.bind(originalSets);
  originalSets.push = (...items: unknown[]) => {
    mounted.current = items[items.length - 1];
    return originalPush(...items);
  };
  rebuild();
  return mounted;
}

Deno.test("group field: empty value renders no instances and one add button with default label", () => {
  const mounted = mountGroup(null);
  assertEquals(mounted.instances().length, 0);
  assertEquals(mounted.addButton().textContent.includes("Toevoegen"), true);
  mounted.container.remove();
});

Deno.test("group field: card for a group has role group and aria-labelledby", () => {
  const mounted = mountGroup(null);
  const card = must(mounted.container.querySelector(".card"), "groepkaart");
  assertEquals(card.getAttribute("role"), "group");
  assertEquals(card.getAttribute("aria-labelledby"), "titel-werk");
  assertEquals(card.getAttribute("data-qid"), "werk");
  mounted.container.remove();
});

Deno.test("group field: entries render instance titles and scoped child input ids", () => {
  const mounted = mountGroup([
    { functie: "Bakker", werkgever: "Bakkerij" },
    { functie: "Slager" },
  ]);
  const blocks = mounted.instances();
  assertEquals(blocks.length, 2);
  assertEquals(
    blocks[0].querySelector(".group-instance-title")?.textContent,
    "Werkervaring 1",
  );
  assertEquals(
    blocks[1].querySelector(".group-instance-title")?.textContent,
    "Werkervaring 2",
  );
  const first = must(
    blocks[0].querySelector("#veld-werk-0-functie"),
    "genest veld",
  );
  assertEquals(asInput(first).value, "Bakker");
  const second = must(
    blocks[1].querySelector("#veld-werk-1-functie"),
    "genest veld",
  );
  assertEquals(asInput(second).value, "Slager");
  mounted.container.remove();
});

Deno.test("group field: remove buttons carry a dutch aria-label with the instance number", () => {
  const mounted = mountGroup([{ functie: "Bakker" }]);
  const remove = must(
    mounted.instances()[0].querySelector(".group-instance-head button"),
    "verwijderknop",
  );
  assertEquals(remove.getAttribute("aria-label"), "Werkervaring 1 verwijderen");
  mounted.container.remove();
});

Deno.test("group field: add click reports a copy of the entries plus one empty object and re-renders", () => {
  const original = [{ functie: "Bakker" }];
  const mounted = mountGroup(original);
  clickElement(mounted.addButton());
  assertEquals(mounted.probe.sets.length, 1);
  assertEquals(mounted.probe.sets[0], [{ functie: "Bakker" }, {}]);
  assert(mounted.probe.sets[0] !== original);
  assertEquals(mounted.probe.saves, 1);
  assertEquals(mounted.instances().length, 2);
  mounted.container.remove();
});

Deno.test("group field: focus moves into the first input of the new instance after add", () => {
  const mounted = mountGroup([{ functie: "Bakker" }]);
  clickElement(mounted.addButton());
  const active = activeInHarness();
  assert(active);
  assertEquals(active?.getAttribute("id"), "veld-werk-1-functie");
  mounted.container.remove();
});

Deno.test("group field: typing in a child input writes into the nested entry under the child qid", () => {
  const mounted = mountGroup([{}]);
  const input = must(
    mounted.instances()[0].querySelector("#veld-werk-0-werkgever"),
    "genest veld",
  );
  typeValue(input, "Bakkerij de Brood");
  assertEquals(mounted.probe.sets, [[{ werkgever: "Bakkerij de Brood" }]]);
  mounted.container.remove();
});

Deno.test("group field: current behaviour - one keystroke in a nested child schedules the save twice", () => {
  const mounted = mountGroup([{}]);
  const input = must(
    mounted.instances()[0].querySelector("#veld-werk-0-werkgever"),
    "genest veld",
  );
  typeValue(input, "Bakkerij de Brood");
  assertEquals(mounted.probe.saves, 2);
  mounted.container.remove();
});

Deno.test("group field: current behaviour - the answer array is mutated in place, not copied", () => {
  const original: Record<string, unknown>[] = [{}];
  const mounted = mountGroup(original);
  const input = must(
    mounted.instances()[0].querySelector("#veld-werk-0-functie"),
    "genest veld",
  );
  typeValue(input, "Bakker");
  assert(mounted.probe.sets[0] === original);
  assertEquals(original[0].functie, "Bakker");
  mounted.container.remove();
});

Deno.test("group field: clearing the only filled child reports null instead of empty entries", () => {
  const mounted = mountGroup([{ functie: "Bakker" }]);
  const input = must(
    mounted.instances()[0].querySelector("#veld-werk-0-functie"),
    "genest veld",
  );
  typeValue(input, "");
  assertEquals(mounted.probe.sets, [null]);
  mounted.container.remove();
});

Deno.test("group field: current behaviour - empty entries in the middle of the list are kept", () => {
  const mounted = mountGroup([{ functie: "Bakker" }, {}]);
  const input = must(
    mounted.instances()[1].querySelector("#veld-werk-1-werkgever"),
    "genest veld",
  );
  typeValue(input, "Slagerij");
  assertEquals(mounted.probe.sets, [
    [{ functie: "Bakker" }, { werkgever: "Slagerij" }],
  ]);
  mounted.container.remove();
});

Deno.test("group field: remove click splices the entry, saves, re-renders and reports null when empty", () => {
  const mounted = mountGroup([{ functie: "Bakker" }]);
  const remove = must(
    mounted.instances()[0].querySelector(".group-instance-head button"),
    "verwijderknop",
  );
  clickElement(remove);
  assertEquals(mounted.probe.sets, [null]);
  assertEquals(mounted.probe.saves, 1);
  assertEquals(mounted.instances().length, 0);
  mounted.container.remove();
});

Deno.test("group field: after removing the last entry focus lands on the add button", () => {
  const mounted = mountGroup([{ functie: "Bakker" }]);
  const remove = must(
    mounted.instances()[0].querySelector(".group-instance-head button"),
    "verwijderknop",
  );
  clickElement(remove);
  const active = activeInHarness();
  assert(active);
  assertEquals(active?.getAttribute("class"), "text-button group-add");
  mounted.container.remove();
});

Deno.test("group field: max entries hides the add button, default max is ten", () => {
  const full = mountGroup(
    Array.from({ length: 10 }, () => ({})),
  );
  assertEquals(full.container.querySelector(".group-add"), null);
  full.container.remove();
  const capped = mountGroup([{}, {}], { max: 2 });
  assertEquals(capped.container.querySelector(".group-add"), null);
  capped.container.remove();
  const open = mountGroup([{}], { max: 2 });
  assert(open.container.querySelector(".group-add"));
  open.container.remove();
});

Deno.test("group field: custom addLabel replaces the default button text", () => {
  const mounted = mountGroup(null, { addLabel: "Nog een baan" });
  assertEquals(mounted.addButton().textContent.includes("Nog een baan"), true);
  mounted.container.remove();
});
