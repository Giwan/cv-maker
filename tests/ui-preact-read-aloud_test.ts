import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { createSessionController } from "../src/application/session-controller.ts";
import { defaultQuestions } from "../src/questions.ts";
import { contactStepIndex } from "../src/ui-preact/wizard-state.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import type { Locale } from "../src/types/locale.ts";

class FakeUtterance {
  text: string;
  lang = "";
  voice: unknown;
  constructor(text: string) {
    this.text = text;
  }
}

function stubSpeech(voices: { lang: string }[] = []) {
  const spoken: FakeUtterance[] = [];
  const synth = {
    cancelled: 0,
    cancel() {
      this.cancelled += 1;
    },
    speak(utterance: FakeUtterance) {
      spoken.push(utterance);
    },
    getVoices() {
      return voices;
    },
  };
  const globals = globalThis as Record<string, unknown>;
  globals.speechSynthesis = synth;
  globals.SpeechSynthesisUtterance = FakeUtterance;
  return {
    spoken,
    synth,
    restore() {
      delete globals.speechSynthesis;
      delete globals.SpeechSynthesisUtterance;
    },
  };
}

function renderWizard(locale: Locale): Element {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "parity-test",
    locale,
  });
  controller.startNewConcept();
  controller.goToStep(contactStepIndex(questions));
  const doc = createPreactDocument();
  return renderInto(
    doc,
    h(Wizard as never, { controller }) as never,
    locale,
  );
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

Deno.test("de wizard biedt luisterknoppen bij stap en vragen", async () => {
  const speech = stubSpeech();
  try {
    const root = renderWizard(DUTCH_LOCALE);
    await flushEffects();
    const questionButton = must(
      root.querySelector(".cards .card .listen-button"),
      "vraagluisterknop",
    );
    await clickIn(questionButton);
    assertEquals(speech.spoken.length, 1);
    assertIncludes(speech.spoken[0].text, "Wat is je volledige naam?");
    assertEquals(speech.spoken[0].lang, "nl-NL");

    const stepButton = must(
      root.querySelector(".screen-subtitle .listen-button"),
      "stapluisterknop",
    );
    await clickIn(stepButton);
    assertEquals(speech.spoken.length, 2);
    assertIncludes(speech.spoken[1].text, "Contactgegevens");
    assertIncludes(speech.spoken[1].text, "werkgever");
    assertEquals(speech.spoken[1].lang, "nl-NL");
    assert(speech.synth.cancelled > 0, "vorige frase wordt niet gestopt");
  } finally {
    speech.restore();
  }
});

Deno.test("de voorlees stem volgt de vraagtaal", async () => {
  const speech = stubSpeech([{ lang: "en-US" }, { lang: "nl-NL" }]);
  try {
    const root = renderWizard(BRITISH_ENGLISH_LOCALE);
    await flushEffects();
    const button = must(
      root.querySelector(".cards .card .listen-button"),
      "vraagluisterknop",
    );
    await clickIn(button);
    assertIncludes(speech.spoken[0].text, "What is your full name?");
    assertEquals(speech.spoken[0].lang, "en-GB");
    assertEquals(
      (speech.spoken[0].voice as { lang: string }).lang,
      "en-US",
    );
  } finally {
    speech.restore();
  }
});

Deno.test("zonder spraaksynthese is er geen luisterknop", async () => {
  const root = renderWizard(DUTCH_LOCALE);
  await flushEffects();
  assertEquals(root.querySelectorAll(".listen-button").length, 0);
});
