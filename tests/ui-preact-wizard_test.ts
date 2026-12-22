import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import {
  clickIn,
  createPreactDocument,
  disabledOf,
  firstField,
  flushEffects,
  focusedInHarness,
  focusIn,
  inputValue,
  renderInto,
  typeIn,
} from "./preact-harness.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import {
  BRITISH_ENGLISH_LOCALE,
  DUTCH_LOCALE,
} from "../src/constants/locale.ts";
import { SHELL_NARROW_QUERY } from "../src/constants/ui.ts";
import type { Locale } from "../src/types/locale.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import type {
  ObjectUrls,
  PdfRenderPort,
  PhotoPort,
} from "../src/types/application.ts";
import type { PhotoServices } from "../src/types/ui/fields.ts";
import type { PdfExportResult } from "../src/types/ui/export.ts";
import type { PreviewServices } from "../src/types/ui/preview.ts";
import { LICENCE_QID } from "../src/constants/fields.ts";
import {
  DOUBLE_CHECK_ICON_PATH,
  SINGLE_CHECK_ICON_PATH,
} from "../src/constants/icons.ts";
import { PHOTO_MIME_TYPES } from "../src/constants/media.ts";
import { QID } from "../src/constants/qids.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { defaultQuestions } from "../src/questions.ts";
import { contactStepIndex } from "../src/ui-preact/wizard-state.ts";
import { FieldCard } from "../src/ui-preact/fields/field-card.tsx";
import { TextField } from "../src/ui-preact/fields/text-field.tsx";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { createExportServices } from "../src/ui-preact/export-freshness.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";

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

function renderCard(
  question: ResolvedQuestion,
  filled: boolean,
  value: unknown = "",
): Element {
  const doc = createPreactDocument();
  return renderInto(
    doc,
    h(FieldCard as never, { question, filled }, [
      h(TextField as never, { question, value, onAnswer: () => {} }),
    ]) as never,
  );
}

function styleOf(element: Element): Record<string, string> {
  return (element as unknown as { style: Record<string, string> }).style;
}

function blockBetween(text: string, start: string, end: string): string {
  const startIndex = text.indexOf(start);
  const endIndex = text.indexOf(end, startIndex + start.length);
  if (startIndex < 0 || endIndex < 0) return "";
  return text.slice(startIndex, endIndex);
}

function narrowShellCss(css: string): string {
  return blockBetween(
    css,
    `@media ${SHELL_NARROW_QUERY}`,
    "@media (max-width: 35em)",
  );
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

Deno.test("preact card shell: title id, qid dataset and hidden check for an empty answer", () => {
  const card = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(card.getAttribute("data-qid"), "test.vraag");
  assertEquals(card.getAttribute("class"), "card card--half");
  const title = must(card.querySelector(".card-title"), "titel");
  assertEquals(title.getAttribute("id"), "titel-test-vraag");
  assertEquals(title.textContent, "Testvraag");
  const check = must(card.querySelector(".check"), "vinkje");
  assertEquals(check.getAttribute("aria-hidden"), "true");
  assertEquals(styleOf(check).visibility, "hidden");
  assertEquals(card.classList.contains("card--filled"), false);
});

Deno.test("preact card shell: a filled answer shows the check and the filled class", () => {
  const card = renderCard(makeQuestion(QUESTION_TYPE.text), true, "Giwan")
    .firstElementChild as Element;
  const check = must(card.querySelector(".check"), "vinkje");
  assertEquals(styleOf(check).visibility, "visible");
  assertEquals(card.classList.contains("card--filled"), true);
});

Deno.test("preact card shell: textarea and group cards span full width, text half", () => {
  const area = renderCard(makeQuestion(QUESTION_TYPE.textarea), false)
    .firstElementChild as Element;
  assertEquals(area.getAttribute("class"), "card card--full");
  const group = renderCard(makeQuestion(QUESTION_TYPE.group), false)
    .firstElementChild as Element;
  assertEquals(group.getAttribute("class"), "card card--full");
  const text = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(text.getAttribute("class"), "card card--half");
});

Deno.test("preact card shell: help text renders inside the head when present", () => {
  const withHelp = renderCard(
    makeQuestion(QUESTION_TYPE.text, { help: "Vul je naam in." }),
    false,
  ).firstElementChild as Element;
  assertEquals(
    withHelp.querySelector(".card-help")?.textContent,
    "Vul je naam in.",
  );
  const plain = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(plain.querySelector(".card-help"), null);
});

Deno.test("preact card shell: a textarea question with an example stacks the example below the field", () => {
  const card = renderCard(
    makeQuestion(QUESTION_TYPE.textarea, {
      example: { "nl-NL": "Voorbeeldprofiel" },
    }),
    false,
  ).firstElementChild as Element;
  const order = [...card.querySelectorAll(".field, .question-example")];
  assertEquals(order.length, 2);
  assert(order[0]?.classList.contains("field"));
  assert(order[1]?.classList.contains("question-example"));
  const example = must(
    card.querySelector(".question-example"),
    "voorbeeldpaneel",
  );
  assertIncludes(example.textContent ?? "", "Voorbeeldprofiel");
  assertIncludes(example.textContent ?? "", UI_NL_NL.fields.exampleLabel);
});

Deno.test("preact card shell: questions without a textarea example keep a plain body", () => {
  const plain = renderCard(makeQuestion(QUESTION_TYPE.textarea), false)
    .firstElementChild as Element;
  assertEquals(plain.querySelector(".question-example"), null);
  const textWithExample = renderCard(
    makeQuestion(QUESTION_TYPE.text, {
      example: { "nl-NL": "Voorbeeld" },
    }),
    false,
  ).firstElementChild as Element;
  assertEquals(textWithExample.querySelector(".question-example"), null);
});

Deno.test("preact card shell: non-group cards have no group role", () => {
  const card = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(card.getAttribute("role"), null);
  assertEquals(card.getAttribute("aria-labelledby"), null);
});

function fakeObjectUrls(): ObjectUrls {
  let counter = 0;
  return {
    create: (bytes, mime) => {
      counter += 1;
      return `blob:fake-${counter}-${mime}-${bytes.byteLength}`;
    },
    revoke: () => {},
  };
}

function fakePhotoServices(): PhotoServices {
  const port: PhotoPort = {
    save: (input) =>
      Promise.resolve({ file: "foto-test.png", mime: input.mime }),
    remove: () => Promise.resolve(),
    read: () => Promise.resolve(new Uint8Array([1, 2, 3])),
  };
  return { port, urls: fakeObjectUrls() };
}

function fakePreviewServices(
  pageCount = 1,
): PreviewServices {
  const port: PdfRenderPort = {
    render: () =>
      Promise.resolve({ bytes: new Uint8Array([37, 80, 68, 70]), pageCount }),
  };
  return { port, urls: fakeObjectUrls() };
}

function renderWizard(
  saveNow?: () => Promise<void>,
  services: { photo?: PhotoServices; preview?: PreviewServices } = {},
  extraProps: Record<string, unknown> = {},
  locale: Locale = DUTCH_LOCALE,
) {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "parity-test",
    locale,
  });
  controller.startNewConcept();
  controller.goToStep(contactStepIndex(questions));
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(Wizard as never, {
      controller,
      saveNow,
      photo: services.photo,
      preview: services.preview,
      ...extraProps,
    }) as never,
    locale,
  );
  return { controller, root };
}

Deno.test("preact wizard slice: renders the real contact step with text inputs and the drivers-license radio", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const title = must(root.querySelector(".screen-title"), "schermtitel");
  assertEquals(title.textContent, "Contactgegevens");
  assertEquals(title.getAttribute("tabindex"), "-1");
  assertEquals(
    root.querySelector(".app-topbar__name")?.textContent,
    "CV-Maker",
  );
  const nameInput = must(firstField(root), "naamveld");
  assertEquals(nameInput.tagName.toLowerCase(), "input");
  assertEquals(nameInput.getAttribute("id"), "veld-basics-name");
  assertEquals(nameInput.getAttribute("aria-labelledby"), "titel-basics-name");
  const card = must(root.querySelector(".card"), "kaart");
  assertEquals(card.getAttribute("data-qid"), "basics.name");
  const licenceCard = must(
    root.querySelector(`[data-qid="${LICENCE_QID}"]`),
    "rijbewijskaart",
  );
  const radioGroup = must(
    licenceCard.querySelector('[role="radiogroup"]'),
    "rijbewijs-radiogroep",
  );
  const radios = [...radioGroup.querySelectorAll("input")];
  assertEquals(radios.length, 2);
  assertEquals(
    radios.map((radio) => radio.getAttribute("name")),
    ["radio-basics-driversLicense", "radio-basics-driversLicense"],
  );
  assertEquals(
    radios[0].getAttribute("id"),
    "radio-basics-driversLicense-Ja",
  );
  assertEquals(radios[0].getAttribute("tabindex"), "0");
});

Deno.test("preact wizard slice: the photo card honestly reports a runtime without photo support", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const photoCard = must(
    root.querySelector('[data-qid="basics.photo"]'),
    "fotokaart",
  );
  const helps = [...photoCard.querySelectorAll(".card-help")].map((element) =>
    element.textContent
  );
  assert(
    helps.some((text) => text.includes("nog niet ondersteund")),
  );
});

Deno.test("preact wizard slice: the photo card renders the migrated photo field when services exist", async () => {
  const { root } = renderWizard(undefined, {
    photo: fakePhotoServices(),
  });
  await flushEffects();
  const photoCard = must(
    root.querySelector('[data-qid="basics.photo"]'),
    "fotokaart",
  );
  const input = must(
    photoCard.querySelector('input[type="file"]'),
    "fotoinvoer",
  );
  assertEquals(input.getAttribute("accept"), PHOTO_MIME_TYPES.join(","));
  const choose = must(
    photoCard.querySelector(".photo-actions button"),
    "kiezenknop",
  );
  assert(choose.textContent.includes("Foto kiezen"));
});

Deno.test("preact wizard: typing drives the controller, revision and filled indicator", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  const before = controller.snapshot().revision;
  const area = must(firstField(root), "tekstveld");
  await typeIn(area, "Ik scherp graag teksten aan.");
  const snapshot = controller.snapshot();
  assertEquals(
    snapshot.concept?.answers[QID.name],
    "Ik scherp graag teksten aan.",
  );
  assert(snapshot.revision > before);
  assertEquals(inputValue(area), "Ik scherp graag teksten aan.");
  const check = must(root.querySelector(".check"), "vinkje");
  assertEquals(styleOf(check).visibility, "visible");
  const card = must(root.querySelector(".card"), "kaart");
  assertEquals(card.classList.contains("card--filled"), true);
});

Deno.test("preact wizard: clearing the answer flips the indicator back", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  const area = must(firstField(root), "tekstveld");
  await typeIn(area, "tekst");
  await typeIn(area, "");
  const snapshot = controller.snapshot();
  assertEquals(snapshot.concept?.answers[QID.name], undefined);
  const check = must(root.querySelector(".check"), "vinkje");
  assertEquals(styleOf(check).visibility, "hidden");
});

Deno.test("preact wizard: the profile step shows the Dutch example beside the summary field", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await clickIn(navButtons(root)[1]);
  const panel = must(
    root.querySelector(".question-example"),
    "voorbeeldpaneel",
  );
  assertIncludes(panel.textContent ?? "", "arts en voorvechtster");
  assertIncludes(panel.textContent ?? "", UI_NL_NL.fields.exampleLabel);
  const card = must(
    root.querySelector('[data-qid="basics.summary"]'),
    "samenvattingskaart",
  );
  assert(card.querySelector(".question-example") !== null);
});

Deno.test("preact wizard: the profile example follows the selected locale", async () => {
  const { root } = renderWizard(
    undefined,
    {},
    {},
    BRITISH_ENGLISH_LOCALE,
  );
  await flushEffects();
  await clickIn(navButtons(root)[1]);
  const panel = must(
    root.querySelector(".question-example"),
    "example panel",
  );
  assertIncludes(panel.textContent ?? "", "physician and campaigner");
  assertIncludes(panel.textContent ?? "", "Example");
});

function railButtons(root: Element): Element[] {
  return [...root.querySelectorAll(".rail-step")];
}

function navButtons(root: Element): Element[] {
  return [...root.querySelectorAll(".topbar-nav button")];
}

function footerNav(root: Element): Element | null {
  return root.querySelector(".step-footer");
}

function footerNavButtons(root: Element): Element[] {
  return [...root.querySelectorAll(".step-footer button")];
}

async function fillName(root: Element): Promise<void> {
  await typeIn(must(firstField(root), "naamveld"), "Giwan");
}

Deno.test("preact wizard layout: only the main column scrolls and it can shrink instead of forcing horizontal page scroll", async () => {
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  assert(css.includes(".app-main"));
  assert(css.includes("overflow-y: auto"));
  assert(css.includes("min-width: 0"));
});

Deno.test("preact wizard layout: below 900 px the sidebar becomes a fly-out drawer with a topbar toggle", async () => {
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  const narrow = narrowShellCss(css);
  assert(narrow.includes(".drawer-toggle"));
  assert(narrow.includes("display: inline-flex"));
  assert(narrow.includes("position: fixed"));
  assert(narrow.includes("translateX(-102%)"));
  assert(narrow.includes(".app-sidebar--drawer-open"));
  assert(css.includes(".drawer-scrim"));
  assert(!narrow.includes("flex-direction: row"));
});

Deno.test("preact wizard shell: the rail lists every default step with aria-current on the active step", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const rail = railButtons(root);
  assertEquals(rail.length, 7);
  assertEquals(rail[0].getAttribute("aria-current"), "step");
  assertEquals(rail[1].getAttribute("aria-current"), null);
  assert(rail[0].textContent.includes("Contactgegevens"));
  assert(rail[6].textContent.includes("Afronden"));
  assertEquals(
    root.querySelector('nav[aria-label="Stappen"]') !== null,
    true,
  );
});

Deno.test("preact wizard shell: the active rail step shares the main background and keeps its folded corner", async () => {
  const { root } = renderWizard();
  await flushEffects();
  assertEquals(root.querySelector(".rail-step__dot"), null);
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  const main = blockBetween(css, ".app-main {", ".narrow {");
  const currentStep = blockBetween(
    css,
    '.step-rail .rail-step[aria-current="step"]',
    ".rail-step:focus-visible",
  );
  assertIncludes(main, "background: var(--surface-desk)");
  assertIncludes(currentStep, "background: var(--surface-desk)");
  assertIncludes(currentStep, "border-color: var(--hairline)");
  assertIncludes(currentStep, 'content: ""');
  assertIncludes(currentStep, "border-top: var(--space-3) solid");
  assertIncludes(currentStep, "border-left: var(--space-3) solid");
});

Deno.test("preact wizard shell: the segmented progressbar preserves the accessible progress contract", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const bar = must(root.querySelector('[role="progressbar"]'), "voortgang");
  assertEquals(bar.getAttribute("aria-valuemin"), "0");
  assertEquals(bar.getAttribute("aria-valuemax"), "100");
  assertEquals(bar.getAttribute("aria-valuenow"), "14");
  assertEquals(bar.getAttribute("aria-valuetext"), "Stap 1 van 7");
  assertEquals(
    root.querySelector(".app-topbar__step")?.textContent,
    "Stap 1 van 7",
  );
  const segments = [...bar.querySelectorAll(".topbar-progress__segment")];
  assertEquals(segments.length, 7);
  assert(segments[0].classList.contains("topbar-progress__segment--current"));
  assert(segments[1].classList.contains("topbar-progress__segment--upcoming"));
  assertEquals(
    bar.querySelector(".topbar-progress__segments")?.getAttribute(
      "aria-hidden",
    ),
    "true",
  );
  assertEquals(bar.querySelector(".topbar-progress-bar"), null);
});

Deno.test("preact wizard shell: five of seven steps has four complete segments and one current segment", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  controller.goToStep(4);
  await flushEffects();
  const bar = must(root.querySelector('[role="progressbar"]'), "voortgang");
  const segments = [...bar.querySelectorAll(".topbar-progress__segment")];

  assertEquals(bar.getAttribute("aria-valuenow"), "71");
  assertEquals(bar.getAttribute("aria-valuetext"), "Stap 5 van 7");
  assertEquals(
    root.querySelector(".app-topbar__step")?.textContent,
    "Stap 5 van 7",
  );
  assertEquals(segments.length, 7);
  assert(
    segments.slice(0, 4).every((segment) =>
      segment.classList.contains("topbar-progress__segment--complete")
    ),
  );
  assert(segments[4].classList.contains("topbar-progress__segment--current"));
  assert(
    segments.slice(5).every((segment) =>
      segment.classList.contains("topbar-progress__segment--upcoming")
    ),
  );
});

Deno.test("preact wizard shell: focus lands on the screen title after render", async () => {
  renderWizard();
  await flushEffects();
  const active = focusedInHarness();
  assert(active);
  assertEquals(active?.getAttribute("class"), "screen-title");
  assertEquals(active?.getAttribute("tabindex"), "-1");
});

Deno.test("preact wizard shell: Vorige is disabled on the first step and Volgende is enabled", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const [previous, next] = navButtons(root);
  assertEquals(disabledOf(previous), true);
  assertEquals(disabledOf(next), false);
  assertEquals(next.textContent, "Volgende: Profiel");
});

Deno.test("preact wizard shell: the step footer repeats previous and next for keyboard users", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  const footer = must(footerNav(root), "stapfooter");
  assertEquals(
    footer.getAttribute("aria-label"),
    UI_NL_NL.wizard.footerNavLabel,
  );
  const [previous, next] = footerNavButtons(root);
  assertEquals(disabledOf(previous), true);
  assertEquals(next.textContent, "Volgende: Profiel");
  await clickIn(next);
  assertEquals(controller.snapshot().stepIndex, 1);
  const [back] = footerNavButtons(root);
  assertEquals(disabledOf(back), false);
  await clickIn(back);
  assertEquals(controller.snapshot().stepIndex, 0);
});

Deno.test("preact wizard shell: the step footer is absent on the final step like the topbar nav", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  await fillName(root);
  await clickIn(railButtons(root)[6]);
  assertEquals(controller.snapshot().stepIndex, 6);
  assertEquals(footerNav(root), null);
});

Deno.test("preact wizard shell: a skip link targets the main landmark for keyboard users", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const skip = must(root.querySelector(".skip-link"), "skiplink");
  assertEquals(skip.getAttribute("href"), "#app-main");
  assertEquals(skip.textContent, UI_NL_NL.common.skipLink);
  const main = must(root.querySelector(".app-main"), "hoofdgebied");
  assertEquals(main.getAttribute("id"), "app-main");
  assertEquals(main.getAttribute("tabindex"), "-1");
});

Deno.test("preact wizard validation: forward navigation stays allowed with an empty required field and marks the step", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  await clickIn(navButtons(root)[1]);
  assertEquals(controller.snapshot().stepIndex, 1);
  assertEquals(root.querySelector('[role="alert"]'), null);
  await clickIn(navButtons(root)[0]);
  assertEquals(controller.snapshot().stepIndex, 0);
  assertEquals(
    root.querySelector('[role="alert"]')?.textContent,
    "Nog niet alle verplichte velden zijn ingevuld.",
  );
  const card = must(
    root.querySelector('[data-qid="basics.name"]'),
    "naamkaart",
  );
  assertEquals(card.classList.contains("card--error"), true);
  assert(
    [...card.querySelectorAll(".field-error")].some((element) =>
      element.textContent === "Dit veld is verplicht."
    ),
  );
  assertEquals(
    railButtons(root)[0].getAttribute("aria-current"),
    "step",
  );
});

Deno.test("preact wizard validation: filling the required answer clears the marking while navigation stays available", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  await clickIn(navButtons(root)[1]);
  await clickIn(navButtons(root)[0]);
  await fillName(root);
  const card = must(
    root.querySelector('[data-qid="basics.name"]'),
    "naamkaart",
  );
  assertEquals(card.classList.contains("card--error"), false);
  assertEquals(root.querySelector('[role="alert"]'), null);
  await clickIn(navButtons(root)[1]);
  assertEquals(controller.snapshot().stepIndex, 1);
  assertEquals(
    controller.snapshot().concept?.ui.lastStepId,
    "profiel",
  );
});

Deno.test("preact wizard validation: emptying a validated required answer marks it again", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await clickIn(navButtons(root)[1]);
  await clickIn(navButtons(root)[0]);
  await fillName(root);
  await typeIn(must(firstField(root), "naamveld"), "");
  const card = must(
    root.querySelector('[data-qid="basics.name"]'),
    "naamkaart",
  );
  assertEquals(card.classList.contains("card--error"), true);
  assertEquals(
    root.querySelector('[role="alert"]')?.textContent,
    "Nog niet alle verplichte velden zijn ingevuld.",
  );
});

Deno.test("preact wizard defect fix: navigation stores the step navigated to instead of the step being left", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  await fillName(root);
  await clickIn(navButtons(root)[1]);
  assertEquals(controller.snapshot().stepIndex, 1);
  assertEquals(controller.snapshot().concept?.ui.lastStepId, "profiel");
});

Deno.test("preact wizard shell: an accepted step change invokes saveNow once", async () => {
  let saves = 0;
  const saveNow = () => {
    saves += 1;
    return Promise.resolve();
  };
  const { root } = renderWizard(saveNow);
  await flushEffects();
  await fillName(root);
  await clickIn(navButtons(root)[1]);
  assertEquals(saves, 1);
  await clickIn(railButtons(root)[1]);
  assertEquals(saves, 1);
});

Deno.test("preact wizard shell: rail buttons jump straight to their step and progress follows", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  await fillName(root);
  await clickIn(railButtons(root)[2]);
  assertEquals(controller.snapshot().stepIndex, 2);
  assertEquals(railButtons(root)[2].getAttribute("aria-current"), "step");
  assertEquals(
    root.querySelector(".screen-title")?.textContent,
    "Werkervaring",
  );
  const bar = must(root.querySelector('[role="progressbar"]'), "voortgang");
  assertEquals(bar.getAttribute("aria-valuenow"), "43");
  assertEquals(bar.getAttribute("aria-valuetext"), "Stap 3 van 7");
});

Deno.test("preact wizard validation: backward navigation stays allowed when a required answer is missing", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  await fillName(root);
  await clickIn(navButtons(root)[1]);
  controller.removeAnswer(QID.name);
  await flushEffects();
  await clickIn(navButtons(root)[0]);
  assertEquals(controller.snapshot().stepIndex, 0);
});

Deno.test("preact wizard shell: the final step honestly reports a runtime without preview support", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  await fillName(root);
  await clickIn(railButtons(root)[6]);
  assertEquals(controller.snapshot().stepIndex, 6);
  assertEquals(root.querySelector(".screen-title")?.textContent, "Afronden");
  assert(root.textContent.includes(UI_NL_NL.preview.unavailableNotice));
  assertEquals(root.querySelector(".topbar-nav"), null);
});

Deno.test("preact wizard shell: the final step renders the real preview through the render port", async () => {
  const { controller, root } = renderWizard(undefined, {
    preview: fakePreviewServices(),
  });
  await flushEffects();
  await fillName(root);
  await clickIn(railButtons(root)[6]);
  assertEquals(controller.snapshot().stepIndex, 6);
  assertEquals(root.querySelector(".screen-title")?.textContent, "Afronden");
  await flushEffects();
  const frame = must(
    root.querySelector("iframe.preview-frame"),
    "previewframe",
  );
  assertEquals(
    frame.getAttribute("title"),
    "Voorbeeld van je curriculum vitae",
  );
  assert(frame.getAttribute("src")?.startsWith("blob:fake-"));
  assert(
    root.textContent.includes("Je CV past op één pagina."),
  );
});

Deno.test("preact wizard shell: navigating back from the preview returns to the previous step and revokes on re-entry", async () => {
  const { controller, root } = renderWizard(undefined, {
    preview: fakePreviewServices(),
  });
  await flushEffects();
  await fillName(root);
  await clickIn(railButtons(root)[6]);
  await flushEffects();
  const back = must(
    root.querySelector(".actions button"),
    "terugknop",
  );
  assertEquals(back.textContent, "Inhoud aanpassen");
  await clickIn(back);
  assertEquals(controller.snapshot().stepIndex, 5);
  assertEquals(root.querySelector("iframe.preview-frame"), null);
  await clickIn(railButtons(root)[6]);
  await flushEffects();
  assert(must(root.querySelector("iframe.preview-frame"), "frame"));
});

Deno.test("preact wizard shell: scrollTo is called with top zero after a step change", async () => {
  const original = globalThis.scrollTo;
  const scrolls: unknown[] = [];
  (globalThis as Record<string, unknown>).scrollTo = (options: unknown) =>
    scrolls.push(options);
  try {
    const { root } = renderWizard();
    await flushEffects();
    await fillName(root);
    await clickIn(navButtons(root)[1]);
    await flushEffects();
    assertEquals(scrolls, [{ top: 0 }]);
  } finally {
    (globalThis as Record<string, unknown>).scrollTo = original;
  }
});

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  ) as Element | undefined;
  return must(found ?? null, `knop '${text}'`);
}

function exitButton(root: Element): Element {
  return buttonWithText(root, UI_NL_NL.wizard.backToStartLabel);
}

function renderWizardWithExit(needsConfirmation: boolean) {
  const calls = { exits: 0 };
  const harness = renderWizard(undefined, {}, {
    backToStart: {
      needsConfirmation,
      onExit: () => {
        calls.exits += 1;
      },
    },
  });
  return { ...harness, calls };
}

Deno.test("preact wizard exit: the shell offers a way back to the start screen on every step", async () => {
  const { root } = renderWizardWithExit(false);
  await flushEffects();
  exitButton(root);
  await clickIn(railButtons(root)[6]);
  exitButton(root);
});

Deno.test("preact wizard exit: a persistent runtime exits immediately without a dialog", async () => {
  const { root, calls } = renderWizardWithExit(false);
  await flushEffects();
  await fillName(root);
  await clickIn(exitButton(root));
  assertEquals(calls.exits, 1);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("preact wizard exit: a memory-only runtime with answers warns before losing them", async () => {
  const { root, calls } = renderWizardWithExit(true);
  await flushEffects();
  await fillName(root);
  await clickIn(exitButton(root));
  assertEquals(calls.exits, 0);
  const dialog = must(root.querySelector('[role="dialog"]'), "dialoog");
  assert(dialog.textContent.includes(UI_NL_NL.wizard.backToStartConfirmTitle));
  assert(
    dialog.textContent.includes(UI_NL_NL.wizard.backToStartConfirmMessage),
  );
  await clickIn(
    must(
      [...dialog.querySelectorAll("button")].find((button) =>
        button.textContent.trim() === UI_NL_NL.wizard.backToStartCancelLabel
      ) ?? null,
      "annuleerknop",
    ),
  );
  assertEquals(calls.exits, 0);
  assertEquals(root.querySelector('[role="dialog"]'), null);
  await clickIn(exitButton(root));
  await clickIn(
    must(
      [...root.querySelectorAll('[role="dialog"] button')].find((button) =>
        button.textContent.trim() === UI_NL_NL.wizard.backToStartConfirmLabel
      ) ?? null,
      "bevestigknop",
    ),
  );
  assertEquals(calls.exits, 1);
});

Deno.test("preact wizard exit: a memory-only runtime without answers exits without warning", async () => {
  const { root, calls } = renderWizardWithExit(true);
  await flushEffects();
  await clickIn(exitButton(root));
  assertEquals(calls.exits, 1);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("preact wizard exit: a web runtime offers a link back to the information site", async () => {
  const { root } = renderWizard(undefined, {}, { siteHref: "../" });
  await flushEffects();
  const link = must(root.querySelector(".app-sidebar__foot a"), "sitelink");
  assertEquals(link.getAttribute("href"), "../");
  assertEquals(link.textContent.trim(), UI_NL_NL.common.siteLink);
});

Deno.test("preact wizard exit: without a site href the sidebar foot offers no link", async () => {
  const { root } = renderWizard();
  await flushEffects();
  assertEquals(root.querySelector(".app-sidebar__foot a"), null);
});

function fakeExportServices(
  outcome: "success" | "cancelled" | "failure",
  exported: unknown[],
) {
  return createExportServices({
    writesBeforeReturning: true,
    exportPdf: (concept): Promise<PdfExportResult | null> => {
      exported.push(concept);
      if (outcome === "cancelled") return Promise.resolve(null);
      if (outcome === "failure") {
        return Promise.reject(new Error("schijf vol"));
      }
      return Promise.resolve({
        pageCount: 1,
        fileName: "cv-test.pdf",
        written: true,
      });
    },
  });
}

function renderWizardWithSave(outcome: "success" | "cancelled" | "failure") {
  const calls = { exits: 0 };
  const exported: unknown[] = [];
  const harness = renderWizard(undefined, {}, {
    backToStart: {
      needsConfirmation: true,
      onExit: () => {
        calls.exits += 1;
      },
    },
    exportServices: fakeExportServices(outcome, exported),
  });
  return { ...harness, calls, exported };
}

async function openExitDialog(root: Element): Promise<Element> {
  await fillName(root);
  await clickIn(exitButton(root));
  return must(root.querySelector('[role="dialog"]'), "dialoog");
}

Deno.test("preact wizard exit: an export-capable runtime offers to save before losing answers", async () => {
  const { root } = renderWizardWithSave("success");
  await flushEffects();
  const dialog = await openExitDialog(root);
  assert(dialog.textContent.includes(UI_NL_NL.wizard.backToStartSaveHint));
  buttonWithText(dialog, UI_NL_NL.wizard.backToStartSaveLabel);
  buttonWithText(dialog, UI_NL_NL.wizard.backToStartDiscardLabel);
  assertEquals(
    [...dialog.querySelectorAll("button")].some((button) =>
      button.textContent.trim() === UI_NL_NL.wizard.backToStartConfirmLabel
    ),
    false,
  );
});

Deno.test("preact wizard exit: saving in the dialog exports the concept and exits honestly", async () => {
  const { root, calls, exported } = renderWizardWithSave("success");
  await flushEffects();
  const dialog = await openExitDialog(root);
  await clickIn(buttonWithText(dialog, UI_NL_NL.wizard.backToStartSaveLabel));
  assertEquals(exported.length, 1);
  assertEquals(calls.exits, 1);
  assertEquals(root.querySelector('[role="dialog"]'), null);
});

Deno.test("preact wizard exit: a cancelled save keeps the dialog open without exiting", async () => {
  const { root, calls, exported } = renderWizardWithSave("cancelled");
  await flushEffects();
  const dialog = await openExitDialog(root);
  await clickIn(buttonWithText(dialog, UI_NL_NL.wizard.backToStartSaveLabel));
  assertEquals(exported.length, 1);
  assertEquals(calls.exits, 0);
  must(root.querySelector('[role="dialog"]'), "dialoog");
});

Deno.test("preact wizard exit: a failing save shows the honest error inside the dialog", async () => {
  const { root, calls } = renderWizardWithSave("failure");
  await flushEffects();
  const dialog = await openExitDialog(root);
  await clickIn(buttonWithText(dialog, UI_NL_NL.wizard.backToStartSaveLabel));
  assertEquals(calls.exits, 0);
  const dialogAfter = must(root.querySelector('[role="dialog"]'), "dialoog");
  assert(
    dialogAfter.textContent.includes(
      UI_NL_NL.preview.exportFailedText("schijf vol"),
    ),
  );
  assertEquals(
    dialogAfter.querySelector('[role="alert"]') === null,
    false,
  );
});

async function jumpToFinalStep(root: Element): Promise<void> {
  await clickIn(railButtons(root)[6]);
}

Deno.test("preact wizard completion: the final step lists missing required questions per step", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await jumpToFinalStep(root);
  const notices = [...root.querySelectorAll(".notice")];
  const summary = notices.find((notice) =>
    notice.textContent.includes(UI_NL_NL.wizard.missingSummaryIntro)
  );
  const notice = must(summary ?? null, "ontbrekende-velden-melding");
  assert(notice.textContent.includes("Wat is je volledige naam?"));
  const jump = must(
    [...notice.querySelectorAll("button")].find((button) =>
      button.textContent.trim() === "Contactgegevens"
    ) ?? null,
    "staplink",
  );
  await clickIn(jump);
  assertEquals(
    root.querySelector(".screen-title")?.textContent,
    "Contactgegevens",
  );
});

Deno.test("preact wizard completion: the summary disappears once every required answer is filled", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await fillName(root);
  await jumpToFinalStep(root);
  assertEquals(
    root.textContent.includes(UI_NL_NL.wizard.missingSummaryIntro),
    false,
  );
});

Deno.test("preact wizard completion: non-final steps never show the completion summary", async () => {
  const { root } = renderWizard();
  await flushEffects();
  assertEquals(
    root.textContent.includes(UI_NL_NL.wizard.missingSummaryIntro),
    false,
  );
});

Deno.test("preact wizard arrival: the pdf-opened notice shows once and disappears after navigation", async () => {
  const { root } = renderWizard(undefined, {}, {
    arrivalNotice: UI_NL_NL.wizard.pdfOpenedNotice,
  });
  await flushEffects();
  const notice = must(
    root.querySelector(".notice--ok"),
    "geopend-melding",
  );
  assert(notice.textContent.includes(UI_NL_NL.wizard.pdfOpenedNotice));
  assertEquals(notice.getAttribute("role"), "status");
  await clickIn(navButtons(root)[1]);
  assertEquals(root.querySelector(".notice--ok"), null);
});

Deno.test("preact wizard arrival: without an arrival notice no success notice renders", async () => {
  const { root } = renderWizard();
  await flushEffects();
  assertEquals(root.querySelector(".notice--ok"), null);
});

function stubWideViewport(): () => void {
  const key = "matchMedia";
  const original = (globalThis as Record<string, unknown>)[key];
  (globalThis as Record<string, unknown>)[key] = (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  return () => {
    if (original === undefined) {
      delete (globalThis as Record<string, unknown>)[key];
      return;
    }
    (globalThis as Record<string, unknown>)[key] = original;
  };
}

Deno.test("preact wizard shell: on wide screens the rail is visible by default, closes with × and reopens with the toggle", async () => {
  const restore = stubWideViewport();
  try {
    const { root } = renderWizard(undefined, {
      preview: fakePreviewServices(),
    });
    await flushEffects();
    const rail = must(root.querySelector(".preview-rail"), "voorbeeldrail");
    assertEquals(rail.classList.contains("preview-rail--open"), true);
    assertEquals(root.querySelector(".preview-toggle"), null);
    const close = must(
      rail.querySelector(".preview-rail__close"),
      "sluitknop",
    );
    assertEquals(close.getAttribute("aria-label"), "Sluiten");
    focusIn(close);
    await clickIn(close);
    assertEquals(rail.classList.contains("preview-rail--open"), false);
    const toggle = must(root.querySelector(".preview-toggle"), "voorbeeldknop");
    assertEquals(toggle.getAttribute("aria-expanded"), "false");
    assert(focusedInHarness() === toggle);
    await clickIn(toggle);
    assertEquals(rail.classList.contains("preview-rail--open"), true);
    assertEquals(root.querySelector(".preview-toggle"), null);
  } finally {
    restore();
  }
});

Deno.test("preact wizard shell: below 1280 px the rail stays hidden until the toggle opens it", async () => {
  const { root } = renderWizard(undefined, { preview: fakePreviewServices() });
  await flushEffects();
  const rail = must(root.querySelector(".preview-rail"), "voorbeeldrail");
  assertEquals(rail.classList.contains("preview-rail--open"), false);
  const toggle = must(root.querySelector(".preview-toggle"), "voorbeeldknop");
  assertEquals(toggle.getAttribute("aria-expanded"), "false");
  await clickIn(toggle);
  assertEquals(rail.classList.contains("preview-rail--open"), true);
  assertEquals(toggle.getAttribute("aria-expanded"), "true");
  const close = must(
    rail.querySelector(".preview-rail__close"),
    "sluitknop",
  );
  focusIn(close);
  await clickIn(close);
  assertEquals(rail.classList.contains("preview-rail--open"), false);
  assert(focusedInHarness() === toggle);
});

Deno.test("preact wizard shell: the step drawer opens with the toggle, closes with × and returns focus", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const sidebar = must(root.querySelector(".app-sidebar"), "zijbalk");
  assertEquals(sidebar.classList.contains("app-sidebar--drawer-open"), false);
  assertEquals(root.querySelector(".drawer-scrim"), null);
  const toggle = must(root.querySelector(".drawer-toggle"), "menuknop");
  assertEquals(toggle.getAttribute("aria-expanded"), "false");
  assertEquals(toggle.getAttribute("aria-controls"), "step-drawer");
  assertEquals(toggle.getAttribute("aria-label"), UI_NL_NL.wizard.drawerLabel);
  focusIn(toggle);
  await clickIn(toggle);
  assertEquals(sidebar.classList.contains("app-sidebar--drawer-open"), true);
  assertEquals(toggle.getAttribute("aria-expanded"), "true");
  const close = must(
    sidebar.querySelector(".app-sidebar__close"),
    "sluitknop",
  );
  assert(focusedInHarness() === close);
  assert(root.querySelector(".drawer-scrim") !== null);
  await clickIn(close);
  assertEquals(sidebar.classList.contains("app-sidebar--drawer-open"), false);
  assertEquals(root.querySelector(".drawer-scrim"), null);
  assert(focusedInHarness() === toggle);
});

Deno.test("preact wizard shell: the drawer closes on scrim click and on step selection", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const sidebar = must(root.querySelector(".app-sidebar"), "zijbalk");
  const toggle = must(root.querySelector(".drawer-toggle"), "menuknop");
  await clickIn(toggle);
  const scrim = must(root.querySelector(".drawer-scrim"), "scrim");
  await clickIn(scrim);
  assertEquals(sidebar.classList.contains("app-sidebar--drawer-open"), false);
  await clickIn(toggle);
  assertEquals(sidebar.classList.contains("app-sidebar--drawer-open"), true);
  await clickIn(railButtons(root)[2]);
  assertEquals(sidebar.classList.contains("app-sidebar--drawer-open"), false);
});

function keydownEvent(key: string, shiftKey = false): Event {
  const event = new Event("keydown", { bubbles: true }) as Event & {
    key: string;
    shiftKey: boolean;
  };
  event.key = key;
  event.shiftKey = shiftKey;
  return event;
}

Deno.test("preact wizard shell: an open drawer traps Tab and shift+Tab inside the sidebar", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const sidebar = must(root.querySelector(".app-sidebar"), "zijbalk");
  await clickIn(must(root.querySelector(".drawer-toggle"), "menuknop"));
  const items = [...sidebar.querySelectorAll(
    'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  )] as Element[];
  const first = must(items[0] ?? null, "eerste drawer-item");
  const last = must(items[items.length - 1] ?? null, "laatste drawer-item");
  focusIn(last);
  sidebar.dispatchEvent(keydownEvent("Tab"));
  assert(focusedInHarness() === first);
  focusIn(first);
  sidebar.dispatchEvent(keydownEvent("Tab", true));
  assert(focusedInHarness() === last);
});

Deno.test("preact wizard shell: a closed drawer leaves Tab order untouched", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const sidebar = must(root.querySelector(".app-sidebar"), "zijbalk");
  const items = [...sidebar.querySelectorAll("button")] as Element[];
  const last = must(items[items.length - 1] ?? null, "laatste rail-item");
  focusIn(last);
  sidebar.dispatchEvent(keydownEvent("Tab"));
  assert(focusedInHarness() === last);
});

function railStatusIcon(step: Element): string | null {
  return step.querySelector(".rail-step__status svg path")
    ?.getAttribute("d") ?? null;
}

Deno.test("preact wizard shell: a fresh wizard shows no fill indicators in the rail", async () => {
  const { root } = renderWizard();
  await flushEffects();

  assertEquals(root.querySelectorAll(".rail-step__status").length, 0);
  assertEquals(railButtons(root)[0].getAttribute("aria-label"), null);
});

Deno.test("preact wizard shell: filling the required name marks the step with a single tick", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await fillName(root);

  const contact = railButtons(root)[0];
  assertEquals(railStatusIcon(contact), SINGLE_CHECK_ICON_PATH);
  assertEquals(
    contact.getAttribute("aria-label"),
    "Contactgegevens — verplichte velden ingevuld",
  );
  assertEquals(root.querySelectorAll(".rail-step__status").length, 1);
});

Deno.test("preact wizard shell: filling every field upgrades the step to a double tick", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await fillName(root);
  await clickIn(navButtons(root)[1]);
  await typeIn(must(firstField(root), "samenvattingveld"), "Over mijzelf.");
  await flushEffects();

  const profile = railButtons(root)[1];
  assertEquals(railStatusIcon(profile), DOUBLE_CHECK_ICON_PATH);
  assertEquals(
    profile.getAttribute("aria-label"),
    "Profiel — alle velden ingevuld",
  );
  assertEquals(
    railStatusIcon(railButtons(root)[0]),
    SINGLE_CHECK_ICON_PATH,
  );
  assertEquals(root.querySelectorAll(".rail-step__status").length, 2);
});
