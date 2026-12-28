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

Deno.test("preact conditional fields: the licence details stay visible while the licence question is unanswered or Ja", async () => {
  const { root } = renderContactStep();
  await flushEffects();
  assert(detailsCard(root));
  await checkIn(licenceRadio(root, "Ja"), true);
  assert(detailsCard(root));
});

Deno.test("preact conditional fields: answering Nee hides the licence details card without deleting the answer", async () => {
  const { controller, root } = renderContactStep();
  await flushEffects();
  const input = must(
    root.querySelector("#veld-basics-driversLicenseDetails"),
    "rijbewijsdetailsveld",
  );
  await typeIn(input, "B — Nederland");
  await checkIn(licenceRadio(root, "Nee"), true);
  assertEquals(detailsCard(root), null);
  assertEquals(
    controller.snapshot().concept?.answers["basics.driversLicenseDetails"],
    "B — Nederland",
  );
});

Deno.test("preact conditional fields: a concept loaded with Nee hides the details card on the first paint", async () => {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "visibility-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  controller.setAnswer("basics.driversLicense", "Nee");
  controller.setAnswer("basics.driversLicenseDetails", "B — Nederland");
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
  assertEquals(detailsCard(root), null);
  await checkIn(licenceRadio(root, "Ja"), true);
  assert(detailsCard(root));
});

Deno.test("preact conditional fields: a separate question set does not inherit another instance's visibility", async () => {
  const first = renderContactStep();
  await flushEffects();
  await checkIn(licenceRadio(first.root, "Nee"), true);
  assertEquals(detailsCard(first.root), null);

  const questions = defaultQuestions();
  const contact = questions.steps[0];
  const details = contact.questions.find((question) =>
    question.qid === "basics.driversLicenseDetails"
  );
  if (!details) throw new Error("rijbewijsdetailsvraag ontbreekt");
  const isolated = createSessionController({
    questions: {
      ...questions,
      id: "isolated-visibility",
      steps: [{ ...contact, questions: [details] }],
    },
    appVersion: "visibility-test",
    locale: DUTCH_LOCALE,
  });
  isolated.startNewConcept();
  isolated.goToStep(0);
  const doc = createPreactDocument();
  const root = renderInto(doc, h(Wizard as never, { controller: isolated }));

  await flushEffects();
  assert(detailsCard(root));
});

Deno.test("preact conditional fields: flipping back to Ja revives the details card with its preserved answer", async () => {
  const { root } = renderContactStep();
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
