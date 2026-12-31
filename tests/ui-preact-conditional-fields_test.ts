import type { Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import {
  checkIn,
  createPreactDocument,
  flushEffects,
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { FieldCard } from "../src/ui-preact/fields/field-card.tsx";
import { GroupField } from "../src/ui-preact/fields/group-field.tsx";
import { TextField } from "../src/ui-preact/fields/text-field.tsx";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { createSessionController } from "../src/application/session-controller.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { LICENCE_DETAILS_QID, LICENCE_QID } from "../src/constants/fields.ts";
import { ANSWER_NO, ANSWER_YES } from "../src/constants/answers.ts";
import { defaultQuestions } from "../src/questions.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";

function must(element: Element | null, what = "element"): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function renderContactStep() {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "visibility-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  controller.goToStep(0);
  const doc = createPreactDocument();
  const root = renderInto(doc, h(Wizard as never, { controller }) as never);
  return { controller, root };
}

function detailsCard(root: Element): Element | null {
  return root.querySelector('[data-qid="basics.driversLicenseDetails"]');
}

function licenceRadio(root: Element, option: string): Element {
  return must(
    root.querySelector(`#radio-basics-driversLicense-${option}`),
    `rijbewijsradio ${option}`,
  );
}

function renderLicenceOnlyStep() {
  const questions = defaultQuestions();
  const contact = questions.steps[0];
  const licence = contact.questions.find((question) =>
    question.qid === LICENCE_QID
  );
  const details = contact.questions.find((question) =>
    question.qid === LICENCE_DETAILS_QID
  );
  if (!licence || !details) throw new Error("rijbewijsvragen ontbreken");
  const controller = createSessionController({
    questions: {
      ...questions,
      id: "isolated-visibility",
      steps: [{ ...contact, questions: [licence, details] }],
    },
    appVersion: "visibility-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  const doc = createPreactDocument();
  const root = renderInto(doc, h(Wizard as never, { controller }) as never);
  return { controller, root };
}

Deno.test("preact conditional fields: Contact hides the licence radio and always shows details", async () => {
  const { controller, root } = renderContactStep();
  await flushEffects();
  assert(detailsCard(root));
  assertEquals(root.querySelector(`[data-qid="${LICENCE_QID}"]`), null);
  controller.setAnswer(LICENCE_QID, ANSWER_YES);
  await flushEffects();
  assert(detailsCard(root));
});

Deno.test("preact conditional fields: Contact keeps licence details and their answer when the legacy answer is Nee", async () => {
  const { controller, root } = renderContactStep();
  await flushEffects();
  const input = must(
    root.querySelector("#veld-basics-driversLicenseDetails"),
    "rijbewijsdetailsveld",
  );
  await typeIn(input, "B — Nederland");
  controller.setAnswer(LICENCE_QID, ANSWER_NO);
  await flushEffects();
  assert(detailsCard(root));
  assertEquals(
    controller.snapshot().concept?.answers[LICENCE_DETAILS_QID],
    "B — Nederland",
  );
});

Deno.test("preact conditional fields: a Contact concept loaded with Nee shows its saved details on the first paint", async () => {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "visibility-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  controller.setAnswer(LICENCE_QID, ANSWER_NO);
  controller.setAnswer(LICENCE_DETAILS_QID, "B — Nederland");
  controller.goToStep(1);
  const stored = controller.snapshot().concept;
  const fresh = createSessionController({
    questions,
    appVersion: "visibility-test",
    locale: DUTCH_LOCALE,
    initialConcept: stored ?? undefined,
  });
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(Wizard as never, { controller: fresh }) as never,
  );
  await flushEffects();
  fresh.goToStep(0);
  await flushEffects();
  const card = must(detailsCard(root), "rijbewijsdetailskaart");
  assertEquals(
    inputValue(must(
      card.querySelector("#veld-basics-driversLicenseDetails"),
      "rijbewijsdetailsveld",
    )),
    "B — Nederland",
  );
  assertEquals(root.querySelector(`[data-qid="${LICENCE_QID}"]`), null);
});

Deno.test("preact conditional fields: a separate non-Contact question set does not inherit another instance's visibility", async () => {
  const first = renderLicenceOnlyStep();
  await flushEffects();
  await checkIn(licenceRadio(first.root, ANSWER_NO), true);
  assertEquals(detailsCard(first.root), null);

  const second = renderLicenceOnlyStep();
  await flushEffects();
  assert(detailsCard(second.root));
});

Deno.test("preact conditional fields: flipping back to Ja revives a non-Contact details card with its preserved answer", async () => {
  const { root } = renderLicenceOnlyStep();
  await flushEffects();
  await typeIn(
    must(
      root.querySelector("#veld-basics-driversLicenseDetails"),
      "rijbewijsdetailsveld",
    ),
    "B — Nederland",
  );
  await checkIn(licenceRadio(root, "Nee"), true);
  assertEquals(detailsCard(root), null);
  await checkIn(licenceRadio(root, "Ja"), true);
  const card = must(detailsCard(root) ?? null, "rijbewijsdetailskaart");
  assertEquals(
    inputValue(must(
      card.querySelector("#veld-basics-driversLicenseDetails"),
      "rijbewijsdetailsveld",
    )),
    "B — Nederland",
  );
});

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

function renderCard(question: ResolvedQuestion) {
  const doc = createPreactDocument();
  return renderInto(
    doc,
    h(FieldCard as never, { question, filled: false }, [
      h(TextField as never, { question, value: "", onAnswer: () => {} }),
    ]) as never,
  );
}

Deno.test("preact field card: a required question shows a visible marker and a hidden dutch hint", () => {
  const root = renderCard(makeQuestion(QUESTION_TYPE.text, { required: true }));
  const title = must(root.querySelector(".card-title"), "kaarttitel");
  const marker = must(
    title.querySelector(".required-marker"),
    "verplichtmarkering",
  );
  assertEquals(marker.textContent, " *");
  assertEquals(
    must(title.querySelector(".visually-hidden"), "verberghint").textContent,
    " verplicht",
  );
});

Deno.test("preact field card: an optional question has no required marker", () => {
  const root = renderCard(makeQuestion(QUESTION_TYPE.text));
  const title = must(root.querySelector(".card-title"), "kaarttitel");
  assertEquals(title.querySelector(".visually-hidden"), null);
  assertEquals(title.textContent, "Testvraag");
});

function buildGroup(qid: string, label: string) {
  const doc = createPreactDocument();
  const question = resolvedQuestion({
    qid,
    type: QUESTION_TYPE.group,
    label,
    questions: [{ qid: "naam", type: QUESTION_TYPE.text, label: "Naam" }],
  } as Question);
  function Harness() {
    const [current] = useState<unknown>([{ naam: "X" }]);
    return h(GroupField as never, {
      question,
      value: current,
      onAnswer: () => {},
    }) as never;
  }
  return renderInto(doc, h(Harness as never, {} as never) as never);
}

Deno.test("preact group field: instance titles use the singular item label for talen and certificaten", () => {
  const talen = buildGroup("languages", "Talen");
  assertEquals(
    talen.querySelector(".group-instance-title")?.textContent,
    "Taal 1",
  );
  assertEquals(
    talen.querySelector(".group-instance-head button")?.getAttribute(
      "aria-label",
    ),
    "Taal 1 verwijderen",
  );
  const certificaten = buildGroup("certificates", "Certificaten");
  assertEquals(
    certificaten.querySelector(".group-instance-title")?.textContent,
    "Certificaat 1",
  );
});

Deno.test("preact group field: unknown groups fall back to the question label for instance titles", () => {
  const root = buildGroup("werk", "Werkervaring");
  assertEquals(
    root.querySelector(".group-instance-title")?.textContent,
    "Werkervaring 1",
  );
});
