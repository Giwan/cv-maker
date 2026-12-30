import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  keydownIn,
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
  onend: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
  finish() {
    this.onend?.();
  }
}

function stubSpeech(voices: { lang: string }[] = []) {
  const spoken: FakeUtterance[] = [];
  const synth = {
    speaking: false,
    pending: false,
    cancelled: 0,
    cancel() {
      this.cancelled += 1;
      this.speaking = false;
      this.pending = false;
    },
    speak(utterance: FakeUtterance) {
      spoken.push(utterance);
      this.speaking = true;
      this.pending = false;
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

function stepListenButton(root: Element): Element {
  return must(
    root.querySelector(".app-header__row .app-header__tools .listen-button"),
    "stapluisterknop",
  );
}

Deno.test("de wizard biedt alleen een luisterknop voor de stapinstructies", async () => {
  const speech = stubSpeech();
  try {
    const root = renderWizard(DUTCH_LOCALE);
    await flushEffects();
    assertEquals(speech.spoken.length, 0);
    assertEquals(root.querySelectorAll(".listen-button").length, 1);
    assertEquals(root.querySelector(".cards .listen-button"), null);
    assertEquals(root.querySelector(".screen-subtitle .listen-button"), null);

    await clickIn(stepListenButton(root));
    assertEquals(speech.spoken.length, 1);
    assertIncludes(speech.spoken[0].text, "Contactgegevens");
    assertIncludes(speech.spoken[0].text, "werkgever");
    assertEquals(speech.spoken[0].lang, "nl-NL");
    assert(speech.synth.cancelled > 0, "vorige frase wordt niet gestopt");
  } finally {
    speech.restore();
  }
});

Deno.test("de luisterknop is alleen een icoon zonder extra titel-tabstops", async () => {
  const speech = stubSpeech();
  try {
    const root = renderWizard(DUTCH_LOCALE);
    await flushEffects();
    const button = stepListenButton(root);
    assertEquals(button.textContent.trim(), "");
    assert(button.querySelector("svg"));
    assertEquals(
      button.getAttribute("aria-label"),
      "Luister naar de instructies",
    );

    const titles = [...root.querySelectorAll(".screen-title, .card-title")];
    assert(titles.length > 0);
    for (const title of titles) {
      assertEquals(title.getAttribute("tabindex") === "0", false);
    }
  } finally {
    speech.restore();
  }
});

Deno.test("de voorlees stem volgt de vraagtaal", async () => {
  const speech = stubSpeech([{ lang: "en-US" }, { lang: "nl-NL" }]);
  try {
    const root = renderWizard(BRITISH_ENGLISH_LOCALE);
    await flushEffects();
    const button = stepListenButton(root);
    assertEquals(button.getAttribute("aria-label"), "Listen to instructions");
    await clickIn(button);
    assertIncludes(speech.spoken[0].text, "Contact details");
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

function altLKeyEvent(): Event {
  const event = new Event("keydown", {
    bubbles: true,
    cancelable: true,
  }) as Event & { key: string; code: string; altKey: boolean };
  event.key = "l";
  event.code = "KeyL";
  event.altKey = true;
  return event;
}

Deno.test("de luisterknop is een schakelaar die opnieuw klikken stopt", async () => {
  const speech = stubSpeech();
  try {
    const root = renderWizard(DUTCH_LOCALE);
    await flushEffects();
    const button = stepListenButton(root);
    assertEquals(button.getAttribute("aria-pressed"), "false");

    await clickIn(button);
    await flushEffects();
    assertEquals(speech.spoken.length, 1);
    assertEquals(button.getAttribute("aria-pressed"), "true");

    await clickIn(button);
    await flushEffects();
    assertEquals(speech.spoken.length, 1);
    assert(speech.synth.cancelled > 0, "tweede klik stopt de spraak niet");
    assertEquals(button.getAttribute("aria-pressed"), "false");
  } finally {
    speech.restore();
  }
});

Deno.test("natuurlijk einde van de spraak zet aria-pressed terug", async () => {
  const speech = stubSpeech();
  try {
    const root = renderWizard(DUTCH_LOCALE);
    await flushEffects();
    const button = stepListenButton(root);
    await clickIn(button);
    await flushEffects();
    assertEquals(button.getAttribute("aria-pressed"), "true");

    speech.spoken[0].finish();
    await flushEffects();
    assertEquals(button.getAttribute("aria-pressed"), "false");
  } finally {
    speech.restore();
  }
});

Deno.test("alt+l bedient dezelfde luisterschakelaar", async () => {
  const speech = stubSpeech();
  try {
    const root = renderWizard(DUTCH_LOCALE);
    await flushEffects();
    const button = stepListenButton(root);
    await keydownIn(root, altLKeyEvent());
    await flushEffects();
    assertEquals(speech.spoken.length, 1);
    assertEquals(button.getAttribute("aria-pressed"), "true");

    await keydownIn(root, altLKeyEvent());
    await flushEffects();
    assertEquals(speech.spoken.length, 1);
    assertEquals(button.getAttribute("aria-pressed"), "false");
  } finally {
    speech.restore();
  }
});
