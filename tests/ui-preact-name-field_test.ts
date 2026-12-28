import type { Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assertEquals } from "./assert.ts";
import {
  blurIn,
  createPreactDocument,
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { QID } from "../src/constants/qids.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";
import { NameField } from "../src/ui-preact/fields/name-field.tsx";
import { AnswerField } from "../src/ui-preact/fields/answer-field.tsx";
import { resolvedQuestion } from "./question-fixtures.ts";

const question: ResolvedQuestion = resolvedQuestion({
  qid: QID.name,
  type: QUESTION_TYPE.text,
  label: "Volledige naam",
  required: true,
} as Question);

function build(
  initial: string,
  component: unknown = NameField,
  currentQuestion: ResolvedQuestion = question,
) {
  const doc = createPreactDocument();
  const sets: { qid: string; value: unknown }[] = [];
  function Harness() {
    const [current, setCurrent] = useState(initial);
    return h(component as never, {
      question: currentQuestion,
      value: current,
      onAnswer: (qid: string, next: unknown) => {
        sets.push({ qid, value: next });
        setCurrent(next as string);
      },
    }) as never;
  }
  const root = renderInto(doc, h(Harness as never, {} as never) as never);
  return { root, sets };
}

function inputs(root: Element): Element[] {
  return [...root.querySelectorAll("input")] as Element[];
}

Deno.test("preact name field: two labelled inputs split the existing full-name answer", () => {
  const { root } = build("Ada King Lovelace");
  const fields = inputs(root);
  assertEquals(fields.length, 2);
  assertEquals(fields[0].getAttribute("id"), "veld-basics-name");
  assertEquals(fields[0].getAttribute("autocomplete"), "given-name");
  assertEquals(
    fields[0].getAttribute("aria-labelledby"),
    "veld-basics-name-label",
  );
  assertEquals(inputValue(fields[0]), "Ada");
  assertEquals(fields[1].getAttribute("id"), "veld-basics-name-last");
  assertEquals(fields[1].getAttribute("autocomplete"), "family-name");
  assertEquals(
    fields[1].getAttribute("aria-labelledby"),
    "veld-basics-name-last-label",
  );
  assertEquals(inputValue(fields[1]), "King Lovelace");
  assertEquals(root.textContent.includes(UI_NL_NL.fields.firstNameLabel), true);
  assertEquals(root.textContent.includes(UI_NL_NL.fields.lastNameLabel), true);
});

Deno.test("preact name field: either input recomposes the same name qid", async () => {
  const { root, sets } = build("Ada Lovelace");
  const fields = inputs(root);
  await typeIn(fields[0], "Grace");
  await typeIn(fields[1], "Hopper");
  assertEquals(sets, [
    { qid: QID.name, value: "Grace Lovelace" },
    { qid: QID.name, value: "Grace Hopper" },
  ]);
  assertEquals(inputValue(fields[0]), "Grace");
  assertEquals(inputValue(fields[1]), "Hopper");
});

Deno.test("preact name field: full-name typing stays intact until blur normalises the parts", async () => {
  const { root, sets } = build("");
  const fields = inputs(root);
  await typeIn(fields[0], "Self-test Person");
  assertEquals(sets, [{ qid: QID.name, value: "Self-test Person" }]);
  assertEquals(inputValue(fields[0]), "Self-test Person");
  await blurIn(fields[0]);
  assertEquals(inputValue(fields[0]), "Self-test");
  assertEquals(inputValue(fields[1]), "Person");
});

Deno.test("preact name field: clearing both parts reports an empty full name", async () => {
  const { root, sets } = build("Ada Lovelace");
  const fields = inputs(root);
  await typeIn(fields[0], "");
  await typeIn(fields[1], "");
  assertEquals(sets.at(-1), { qid: QID.name, value: "" });
});

Deno.test("preact name field: answer dispatch splits only the existing name qid", () => {
  const split = build("Ada Lovelace", AnswerField);
  assertEquals(inputs(split.root).length, 2);
  const plain = build("Senior Engineer", AnswerField, {
    ...question,
    qid: "basics.label",
  });
  assertEquals(inputs(plain.root).length, 1);
});
