import { h } from "preact";
import { assertEquals } from "./assert.ts";
import { createPreactDocument, renderInto } from "./preact-harness.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { cvAbbreviationTokens } from "../src/cv-abbreviation.ts";
import type { Question, Step } from "../src/types/questions.ts";
import { CvText } from "../src/ui-preact/cv-text.tsx";
import { FieldCard } from "../src/ui-preact/fields/field-card.tsx";
import { StepRail, WizardNavigation } from "../src/ui-preact/wizard-chrome.tsx";

Deno.test("cv abbreviation tokens find standalone and compound uses", () => {
  assertEquals(cvAbbreviationTokens("Een cv en een concept-cv."), [
    { text: "Een ", abbreviation: false },
    { text: "cv", abbreviation: true },
    { text: " en een concept-", abbreviation: false },
    { text: "cv", abbreviation: true },
    { text: ".", abbreviation: false },
  ]);
});

Deno.test("cv abbreviation tokens preserve sentence casing", () => {
  assertEquals(cvAbbreviationTokens("Cv openen mislukt."), [
    { text: "Cv", abbreviation: true },
    { text: " openen mislukt.", abbreviation: false },
  ]);
});

Deno.test("cv abbreviation tokens leave product and file names intact", () => {
  assertEquals(cvAbbreviationTokens("CV-Maker gebruikt cv-data.json"), [
    { text: "CV-Maker gebruikt cv-data.json", abbreviation: false },
  ]);
});

Deno.test("cv text renders the abbreviation with its expansion", () => {
  const doc = createPreactDocument();
  const root = renderInto(doc, h(CvText, { text: "Een cv maken" }));
  const abbreviation = root.querySelector("abbr");

  assertEquals(abbreviation?.textContent, "CV");
  assertEquals(abbreviation?.getAttribute("title"), "curriculum vitae");
  assertEquals(root.textContent, "Een CV maken");
});

Deno.test("question copy renders cv abbreviations with their expansion", () => {
  const question: Question = {
    qid: "test.cv",
    type: QUESTION_TYPE.text,
    label: "Cv-gegevens",
    help: "Vul je cv in.",
  };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(FieldCard as never, { question, filled: false }) as never,
  );

  const abbreviations = [...root.querySelectorAll("abbr")];
  assertEquals(abbreviations.length, 2);
  assertEquals(abbreviations[0].getAttribute("title"), "curriculum vitae");
  assertEquals(abbreviations[1].getAttribute("title"), "curriculum vitae");
});

Deno.test("wizard navigation copy renders cv abbreviations with their expansion", () => {
  const step: Step = {
    id: "cv-stap",
    title: "Cv-controleren",
    questions: [],
  };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(StepRail as never, {
      steps: [step],
      stepIndex: 0,
      onGoToStep: () => {},
    }) as never,
  );

  const abbreviation = root.querySelector(".rail-step__title abbr");
  assertEquals(abbreviation?.textContent, "CV");
  assertEquals(abbreviation?.getAttribute("title"), "curriculum vitae");
});

Deno.test("wizard next-step copy renders cv abbreviations with their expansion", () => {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(WizardNavigation as never, {
      stepIndex: 0,
      totalSteps: 3,
      nextTitle: "Cv-controleren",
      onGoToStep: () => {},
    }) as never,
  );

  const abbreviation = root.querySelector("abbr");
  assertEquals(abbreviation?.textContent, "CV");
  assertEquals(abbreviation?.getAttribute("title"), "curriculum vitae");
});
