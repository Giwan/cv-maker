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
import type { StorageMode } from "../src/types/browser-storage.ts";
import type { StorageControlProps } from "../src/types/ui/wizard.ts";
import { LICENCE_DETAILS_QID, LICENCE_QID } from "../src/constants/fields.ts";
import { ANSWER_NO } from "../src/constants/answers.ts";
import {
  PERSISTENCE_KIND,
  STORAGE_MODE,
} from "../src/constants/browser-storage.ts";
import {
  ARROW_BACK_ICON_PATH,
  BOOKMARK_ADD_ICON_PATH,
  CHECK_CIRCLE_ICON_PATH,
  CHECK_ICON_PATH,
  DELETE_OUTLINE_ICON_PATH,
  REFRESH_ICON_PATH,
  VISIBILITY_OFF_ICON_PATH,
} from "../src/constants/icons.ts";
import { MIME_PNG, PHOTO_MIME_TYPES } from "../src/constants/media.ts";
import { QID } from "../src/constants/qids.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { defaultQuestions } from "../src/questions.ts";
import { isPresent } from "../src/guards.ts";
import { contactStepIndex } from "../src/ui-preact/wizard-state.ts";
import { stepIconPath } from "../src/ui-preact/question-icons.ts";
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

function elementIds(root: Element): string[] {
  return [...root.querySelectorAll("[id]")].flatMap((element) => {
    const id = element.getAttribute("id");
    return isPresent(id) ? [id] : [];
  });
}

Deno.test("preact card shell: title id, qid dataset and hidden check for an empty answer", () => {
  const card = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(card.getAttribute("data-qid"), "test.vraag");
  assertEquals(card.getAttribute("class"), "card question-card card--half");
  const title = must(card.querySelector(".card-title"), "titel");
  assertEquals(title.getAttribute("id"), "titel-test-vraag");
  assertEquals(title.textContent, "Testvraag");
  const check = must(card.querySelector(".check"), "vinkje");
  assertEquals(check.getAttribute("aria-hidden"), "true");
  assertEquals(styleOf(check).visibility, "hidden");
  assertEquals(styleOf(check).opacity, 0);
  assertEquals(card.querySelector(".visually-hidden"), null);
  assertEquals(card.classList.contains("card--filled"), false);
});

Deno.test("preact card shell: a filled answer shows the check and the filled class", () => {
  const card = renderCard(makeQuestion(QUESTION_TYPE.text), true, "Giwan")
    .firstElementChild as Element;
  const check = must(card.querySelector(".check"), "vinkje");
  assertEquals(styleOf(check).visibility, "visible");
  assertEquals(styleOf(check).opacity, 1);
  assertEquals(
    card.querySelector(".visually-hidden")?.textContent,
    UI_NL_NL.fields.cardFilledStatus,
  );
  assertEquals(card.classList.contains("card--filled"), true);
});

Deno.test("preact card shell: textarea cards span full width, groups use sections, text half", () => {
  const area = renderCard(makeQuestion(QUESTION_TYPE.textarea), false)
    .firstElementChild as Element;
  assertEquals(area.getAttribute("class"), "card question-card card--full");
  const group = renderCard(makeQuestion(QUESTION_TYPE.group), false)
    .firstElementChild as Element;
  assertEquals(group.getAttribute("class"), "card question-card group-section");
  const text = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(text.getAttribute("class"), "card question-card card--half");
});

Deno.test("preact card shell: help text renders inside the head when present", () => {
  const withHelp = renderCard(
    makeQuestion(QUESTION_TYPE.text, { help: "Vul je naam in." }),
    false,
  ).firstElementChild as Element;
  const help = must(withHelp.querySelector(".card-help"), "hulptekst");
  assertEquals(help.textContent, "Vul je naam in.");
  assertEquals(help.getAttribute("id"), "veld-test-vraag-help");
  assertEquals(
    withHelp.querySelector("input")?.getAttribute("aria-describedby"),
    "veld-test-vraag-help",
  );
  const plain = renderCard(makeQuestion(QUESTION_TYPE.text), false)
    .firstElementChild as Element;
  assertEquals(plain.querySelector(".card-help"), null);
  assertEquals(
    plain.querySelector("input")?.getAttribute("aria-describedby"),
    null,
  );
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

function storageControl(mode: StorageMode): StorageControlProps {
  return {
    state: {
      storageIntent: mode,
      storageMode: mode,
      persistence: { kind: PERSISTENCE_KIND.idle },
      activeDraftId: null,
      storedDrafts: [],
    },
    onRemember: () => {},
    onTemporary: () => {},
  };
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

Deno.test("preact contact layout: photo leads and the fields form the designed rows without card chrome", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const cards = [...root.querySelectorAll(".question-card")] as Element[];
  assertEquals(
    cards.map((card) => card.getAttribute("data-qid")),
    [
      QID.photo,
      QID.name,
      "basics.label",
      "basics.phone",
      "basics.email",
      "basics.location.city",
      LICENCE_DETAILS_QID,
    ],
  );
  const widths: Record<string, string> = {
    [QID.photo]: "card--full",
    [QID.name]: "card--full",
    "basics.label": "card--full",
    "basics.phone": "card--half",
    "basics.email": "card--half",
    "basics.location.city": "card--half",
    [LICENCE_DETAILS_QID]: "card--half",
  };
  for (const card of cards) {
    const qid = card.getAttribute("data-qid") ?? "";
    assertEquals(card.classList.contains(widths[qid]), true, qid);
    assertEquals(card.querySelector(".card-head"), null, qid);
    assertEquals(card.querySelector(".check"), null, qid);
  }
  assertEquals(root.querySelectorAll(".field-label").length, 7);
  assertIncludes(root.textContent, "Functietitel / kopregel");
  assertEquals(
    root.querySelector("#veld-basics-label")?.getAttribute("autocomplete"),
    "organization-title",
  );
  assertEquals(
    root.querySelector("#veld-basics-phone")?.getAttribute("autocomplete"),
    "tel",
  );
  assertEquals(
    root.querySelector("#veld-basics-email")?.getAttribute("autocomplete"),
    "email",
  );
  assertEquals(
    root.querySelector("#veld-basics-location-city")?.getAttribute(
      "autocomplete",
    ),
    "address-level2",
  );
});

Deno.test("preact contact layout: compact fields keep help accessible without visible card chrome", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const input = must(
    root.querySelector("#veld-basics-driversLicenseDetails"),
    "rijbewijsdetailsveld",
  );
  const helpId = input.getAttribute("aria-describedby");
  assertEquals(helpId, "veld-basics-driversLicenseDetails-help");
  const help = must(root.querySelector(`#${helpId}`), "rijbewijshulp");
  assert(help.classList.contains("visually-hidden"));
  assertIncludes(help.textContent, "Vermeld de categorie en het land");
});

Deno.test("preact contact layout: every element id is unique", async () => {
  const { root } = renderWizard(undefined, { photo: fakePhotoServices() });
  await flushEffects();
  const ids = elementIds(root);
  assertEquals(new Set(ids).size, ids.length);
});

Deno.test("preact contact layout: licence details stay editable when the legacy answer is No", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  controller.setAnswer(LICENCE_QID, ANSWER_NO);
  controller.setAnswer(LICENCE_DETAILS_QID, "B - Netherlands");
  await flushEffects();
  const input = must(
    root.querySelector("#veld-basics-driversLicenseDetails"),
    "rijbewijsdetailsveld",
  );
  assertEquals(inputValue(input), "B - Netherlands");
  assertEquals(root.querySelector(`[data-qid="${LICENCE_QID}"]`), null);
  await typeIn(input, "C - Netherlands");
  assertEquals(
    controller.snapshot().concept?.answers[LICENCE_DETAILS_QID],
    "C - Netherlands",
  );
  assertEquals(
    controller.snapshot().concept?.answers[LICENCE_QID],
    ANSWER_NO,
  );
});

Deno.test("preact contact layout: other steps keep their standard card headers", async () => {
  const { controller, root } = renderWizard();
  await fillName(root);
  controller.goToStep(1);
  await flushEffects();
  const card = must(
    root.querySelector(`[data-qid="${QID.summary}"]`),
    "samenvattingskaart",
  );
  assert(card.querySelector(".card-head"));
  assert(card.querySelector(".check"));
});

Deno.test("preact wizard slice: renders the real contact step with compact fields and licence details", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const title = must(root.querySelector(".screen-title"), "schermtitel");
  assertEquals(title.textContent, "Contactgegevens");
  assertEquals(title.getAttribute("tabindex"), "-1");
  assertEquals(
    root.querySelector(".app-topbar__name")?.textContent,
    "CV-Maker",
  );
  const nameInput = must(
    root.querySelector("#veld-basics-name"),
    "naamveld",
  );
  assertEquals(nameInput.tagName.toLowerCase(), "input");
  assertEquals(
    nameInput.getAttribute("aria-labelledby"),
    "veld-basics-name-label",
  );
  const card = must(
    root.querySelector(`[data-qid="${QID.name}"]`),
    "kaart",
  );
  assertEquals(card.getAttribute("data-qid"), QID.name);
  assertEquals(root.querySelector(`[data-qid="${LICENCE_QID}"]`), null);
  assert(
    root.querySelector("#veld-basics-driversLicenseDetails"),
    "rijbewijsdetailsveld",
  );
});

Deno.test("preact wizard contact photo: hide and show persist metadata without deleting or reloading the upload", async () => {
  let reads = 0;
  let removals = 0;
  const photo = fakePhotoServices();
  photo.port.read = () => {
    reads += 1;
    return Promise.resolve(new Uint8Array([1, 2, 3]));
  };
  photo.port.remove = () => {
    removals += 1;
    return Promise.resolve();
  };
  const { controller, root } = renderWizard(undefined, { photo });
  await flushEffects();
  const answer = { file: "foto-test.png", mime: MIME_PNG };
  controller.setAnswer(QID.photo, answer);
  await flushEffects();
  assertEquals(reads, 1);

  await clickIn(buttonWithText(root, UI_NL_NL.photo.hideLabel));
  assertEquals(controller.snapshot().concept?.ui.photoHidden, true);
  assertEquals(controller.snapshot().concept?.answers[QID.photo], answer);
  await clickIn(buttonWithText(root, UI_NL_NL.photo.showLabel));
  assertEquals(controller.snapshot().concept?.ui.photoHidden, undefined);
  assertEquals(controller.snapshot().concept?.answers[QID.photo], answer);

  await fillName(root);
  assertEquals(reads, 1);
  assertEquals(removals, 0);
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
    helps.some((text) =>
      text.includes("Foto's kun je hier nog niet gebruiken.")
    ),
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

Deno.test("preact wizard: typing drives the controller, revision and filled state without contact card chrome", async () => {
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
  assertEquals(root.querySelector(".check"), null);
  const card = must(
    root.querySelector(`[data-qid="${QID.name}"]`),
    "kaart",
  );
  assertEquals(card.classList.contains("card--filled"), true);
});

Deno.test("preact wizard: clearing the answer flips the filled state back", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  const area = must(firstField(root), "tekstveld");
  await typeIn(area, "tekst");
  await typeIn(area, "");
  const snapshot = controller.snapshot();
  assertEquals(snapshot.concept?.answers[QID.name], undefined);
  const card = must(
    root.querySelector(`[data-qid="${QID.name}"]`),
    "kaart",
  );
  assertEquals(card.classList.contains("card--filled"), false);
  assertEquals(root.querySelector(".check"), null);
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

Deno.test("preact wizard layout: step content uses the shared narrow measure", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const main = must(root.querySelector("main.app-main"), "hoofdinhoud");

  assertEquals(main.firstElementChild?.classList.contains("narrow"), true);
});

Deno.test("preact wizard layout: the narrow preview anchors below the topbar", async () => {
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  const body = blockBetween(css, ".app-body {", ".app-sidebar {");
  const preview = blockBetween(css, ".preview-rail {", ".preview-rail--open {");

  assertIncludes(body, "position: relative");
  assertIncludes(preview, "position: absolute");
  assert(!preview.includes("position: fixed"));
});

Deno.test("preact wizard layout: off-canvas panels stay inside the fixed shell", async () => {
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  const body = blockBetween(css, ".app-body {", ".app-sidebar {");

  assertIncludes(body, "overflow: hidden");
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
  const navigation = must(
    root.querySelector('nav[aria-label="Onderdelen"]'),
    "stappen",
  );
  assertEquals(
    navigation.querySelector(".step-rail__caption")?.textContent,
    "Onderdelen",
  );
});

Deno.test("preact wizard shell: the rail shows active numbers and inactive completion status", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  await fillName(root);
  controller.goToStep(1);
  await flushEffects();
  const [completed, current] = railButtons(root);
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  const rail = blockBetween(css, ".rail-step {", ".step-rail .rail-step:hover");

  assert(completed.querySelector(".rail-step__status"));
  assert(completed.querySelector(".rail-step__number") === null);
  assertEquals(current.querySelector(".rail-step__number")?.textContent, "2");
  assert(current.querySelector(".rail-step__status") === null);
  assertEquals(
    current.querySelector(".rail-step__icon + .rail-step__number"),
    null,
  );
  assertIncludes(rail, "gap: var(--space-2)");
  assertIncludes(rail, "padding: var(--space-2) var(--space-6);");
  assertIncludes(rail, "border-radius: var(--radius-none);");
});

Deno.test("preact wizard shell: the rail label groups its icon and title beside the metadata", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const current = railButtons(root)[0];
  const label = must(current.querySelector(".rail-step__label"), "staplabel");
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  const labelCss = blockBetween(
    css,
    ".rail-step__label {",
    ".rail-step__meta {",
  );

  assert(label.querySelector(".rail-step__icon"));
  assertEquals(
    label.querySelector(".rail-step__title")?.textContent,
    "Contactgegevens",
  );
  assertEquals(
    label.nextElementSibling?.classList.contains("rail-step__meta"),
    true,
  );
  assertIncludes(labelCss, "display: flex");
  assertIncludes(labelCss, "flex: 1");
  assertIncludes(labelCss, "min-width: 0");
});

Deno.test("preact wizard shell: the active rail step uses ClearCV blue without a folded corner", async () => {
  const { root } = renderWizard();
  await flushEffects();
  assertEquals(root.querySelector(".rail-step__dot"), null);
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  const currentStep = blockBetween(
    css,
    '.step-rail .rail-step[aria-current="step"]',
    ".rail-step:focus-visible",
  );
  assertIncludes(currentStep, "background: var(--primary)");
  assert(!currentStep.includes("border-color:"));
  assertIncludes(currentStep, "color: var(--on-primary)");
  assertIncludes(currentStep, ".rail-step__number");
  assert(!currentStep.includes('content: ""'));
  assert(!currentStep.includes("border-top:"));
  assert(!currentStep.includes("border-left:"));
});

Deno.test("preact wizard shell: the topbar progressbar preserves the accessible progress contract", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const bar = must(root.querySelector('[role="progressbar"]'), "voortgang");
  assertEquals(bar.getAttribute("aria-valuemin"), "0");
  assertEquals(bar.getAttribute("aria-valuemax"), "100");
  assertEquals(bar.getAttribute("aria-valuenow"), "14");
  assertEquals(bar.getAttribute("aria-valuetext"), "Stap 1 van 7");
  assertEquals(root.querySelector(".app-topbar__step"), null);
  assert(root.querySelector(".screen-count") === null);
  const fill = must(
    bar.querySelector(".topbar-progress__fill"),
    "voortgangvulling",
  );
  assertEquals(fill.getAttribute("aria-hidden"), "true");
  assertIncludes(styleOf(fill).cssText ?? "", "scaleX(0.14)");
});

Deno.test("preact wizard shell: a temporary browser draft reports PDF-only storage", async () => {
  const { root } = renderWizard(undefined, {}, { persistentByDefault: false });
  await flushEffects();

  assertEquals(
    root.querySelector(".app-topbar__storage")?.textContent,
    UI_NL_NL.storage.statePdfOnly,
  );
});

Deno.test("preact wizard shell: a remembered browser draft reports browser storage", async () => {
  const { root } = renderWizard(undefined, {}, {
    persistentByDefault: false,
    storage: storageControl(STORAGE_MODE.remembered),
  });
  await flushEffects();

  assertEquals(
    root.querySelector(".app-topbar__storage")?.textContent,
    UI_NL_NL.storage.stateBrowserRemembered,
  );
});

Deno.test("preact wizard shell: the desktop runtime reports device storage", async () => {
  const { root } = renderWizard(undefined, {}, { persistentByDefault: true });
  await flushEffects();

  assertEquals(
    root.querySelector(".app-topbar__storage")?.textContent,
    UI_NL_NL.storage.stateRemembered,
  );
});

Deno.test("preact wizard shell: five of seven steps fills the hairline to seventy-one percent", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  controller.goToStep(4);
  await flushEffects();
  const bar = must(root.querySelector('[role="progressbar"]'), "voortgang");
  const fill = must(
    bar.querySelector(".topbar-progress__fill"),
    "voortgangvulling",
  );

  assertEquals(bar.getAttribute("aria-valuenow"), "71");
  assertEquals(bar.getAttribute("aria-valuetext"), "Stap 5 van 7");
  assert(root.querySelector(".screen-count") === null);
  assertIncludes(styleOf(fill).cssText ?? "", "scaleX(0.71)");
});

Deno.test("preact wizard shell: the page title carries its step icon without a visible counter", async () => {
  const { root } = renderWizard();
  await flushEffects();
  const icon = must(root.querySelector(".screen-title__icon"), "step icon");

  assertEquals(
    icon.querySelector("path")?.getAttribute("d"),
    stepIconPath("contact"),
  );
  assert(root.querySelector(".screen-count") === null);
  assert(root.querySelector('[role="progressbar"]'));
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
  assertEquals(
    previous.querySelector("path")?.getAttribute("d"),
    ARROW_BACK_ICON_PATH,
  );
});

Deno.test("preact wizard shell: the certificates step offers Next: Finish", async () => {
  const { controller, root } = renderWizard();
  await flushEffects();
  controller.goToStep(controller.snapshot().questions.steps.length - 2);
  await flushEffects();
  const [, next] = navButtons(root);
  assertEquals(next.textContent, "Volgende: Afronden");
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

Deno.test("preact wizard shell: the step footer is absent on the final step", async () => {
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
  assert(root.querySelector(".topbar-nav"));
});

Deno.test("preact wizard shell: the topbar navigation stays visible on the final step with previous and save as PDF", async () => {
  const exported: unknown[] = [];
  const { controller, root } = renderWizard(undefined, {}, {
    exportServices: fakeExportServices("success", exported),
  });
  await flushEffects();
  await fillName(root);
  await clickIn(railButtons(root)[6]);
  assertEquals(controller.snapshot().stepIndex, 6);

  const topbarNav = must(root.querySelector(".topbar-nav"), "topbar-nav");
  const [previous, savePdf] = [...topbarNav.querySelectorAll("button")];
  assertEquals(disabledOf(previous), false);
  assert(previous.classList.contains("outlined-button"));
  assertEquals(
    previous.querySelector("path")?.getAttribute("d"),
    ARROW_BACK_ICON_PATH,
  );
  assertEquals(savePdf.textContent.trim(), UI_NL_NL.wizard.savePdfLabel);

  await clickIn(savePdf);
  assertEquals(exported.length, 1);
});

Deno.test("preact wizard shell: the topbar previous button on the final step returns to the previous step", async () => {
  const exported: unknown[] = [];
  const { controller, root } = renderWizard(undefined, {}, {
    exportServices: fakeExportServices("success", exported),
  });
  await flushEffects();
  await fillName(root);
  await clickIn(railButtons(root)[6]);
  assertEquals(controller.snapshot().stepIndex, 6);

  const topbarNav = must(root.querySelector(".topbar-nav"), "topbar-nav");
  const [previous] = [...topbarNav.querySelectorAll("button")];
  await clickIn(previous);
  assertEquals(controller.snapshot().stepIndex, 5);
});

Deno.test("preact wizard shell: the final step renders the real preview through the render port", async () => {
  const { controller, root } = renderWizard(undefined, {
    preview: fakePreviewServices(),
  });
  await flushEffects();
  await fillName(root);
  await clickIn(railButtons(root)[6]);
  assertEquals(controller.snapshot().stepIndex, 6);
  assertEquals(
    root.querySelector(".screen-title")?.textContent,
    UI_NL_NL.finish.title,
  );
  await flushEffects();
  const frame = must(
    root.querySelector("iframe.finish-preview__frame"),
    "previewframe",
  );
  assertEquals(
    frame.getAttribute("title"),
    "Voorbeeld van je curriculum vitae",
  );
  assert(frame.getAttribute("src")?.startsWith("blob:fake-"));
  assert(
    root.textContent.includes(UI_NL_NL.finish.formattedOnePage),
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
  assert(must(root.querySelector("iframe.finish-preview__frame"), "frame"));
  await clickIn(railButtons(root)[5]);
  assertEquals(controller.snapshot().stepIndex, 5);
  assertEquals(root.querySelector("iframe.finish-preview__frame"), null);
  await clickIn(railButtons(root)[6]);
  await flushEffects();
  assert(must(root.querySelector("iframe.finish-preview__frame"), "frame"));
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

function renderSidebarUtilities(mode: StorageMode) {
  return renderWizard(undefined, {}, {
    storage: storageControl(mode),
    backToStart: { needsConfirmation: false, onExit: () => {} },
    siteHref: "../",
  });
}

Deno.test("preact wizard shell: temporary storage and utility controls use semantic icons", async () => {
  const { root } = renderSidebarUtilities(STORAGE_MODE.temporary);
  await flushEffects();

  assertEquals(
    root.querySelector(".storage-footnote__state path")?.getAttribute("d"),
    VISIBILITY_OFF_ICON_PATH,
  );
  assertEquals(
    buttonWithText(root, UI_NL_NL.storage.rememberLabel).querySelector("path")
      ?.getAttribute("d"),
    BOOKMARK_ADD_ICON_PATH,
  );
  assertEquals(
    exitButton(root).querySelector("path")?.getAttribute("d"),
    REFRESH_ICON_PATH,
  );
  assertEquals(
    must(root.querySelector(".app-sidebar__foot a"), "sitelink").querySelector(
      "path",
    )?.getAttribute("d"),
    ARROW_BACK_ICON_PATH,
  );
});

Deno.test("preact wizard shell: remembered storage uses its saved state and withdrawal icons", async () => {
  const { root } = renderSidebarUtilities(STORAGE_MODE.remembered);
  await flushEffects();

  assertEquals(
    root.querySelector(".storage-footnote__state path")?.getAttribute("d"),
    CHECK_CIRCLE_ICON_PATH,
  );
  assertEquals(
    buttonWithText(root, UI_NL_NL.storage.temporaryLabel).querySelector("path")
      ?.getAttribute("d"),
    DELETE_OUTLINE_ICON_PATH,
  );
});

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
  assertEquals(root.querySelector("dialog"), null);
});

Deno.test("preact wizard exit: a memory-only runtime with answers warns before losing them", async () => {
  const { root, calls } = renderWizardWithExit(true);
  await flushEffects();
  await fillName(root);
  await clickIn(exitButton(root));
  assertEquals(calls.exits, 0);
  const dialog = must(root.querySelector("dialog"), "dialoog");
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
  assertEquals(root.querySelector("dialog"), null);
  await clickIn(exitButton(root));
  await clickIn(
    must(
      [...root.querySelectorAll("dialog button")].find((button) =>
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
  assertEquals(root.querySelector("dialog"), null);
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
  return must(root.querySelector("dialog"), "dialoog");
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
  assertEquals(root.querySelector("dialog"), null);
});

Deno.test("preact wizard exit: a cancelled save keeps the dialog open without exiting", async () => {
  const { root, calls, exported } = renderWizardWithSave("cancelled");
  await flushEffects();
  const dialog = await openExitDialog(root);
  await clickIn(buttonWithText(dialog, UI_NL_NL.wizard.backToStartSaveLabel));
  assertEquals(exported.length, 1);
  assertEquals(calls.exits, 0);
  must(root.querySelector("dialog"), "dialoog");
});

Deno.test("preact wizard exit: a failing save shows the honest error inside the dialog", async () => {
  const { root, calls } = renderWizardWithSave("failure");
  await flushEffects();
  const dialog = await openExitDialog(root);
  await clickIn(buttonWithText(dialog, UI_NL_NL.wizard.backToStartSaveLabel));
  assertEquals(calls.exits, 0);
  const dialogAfter = must(root.querySelector("dialog"), "dialoog");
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
  assert(notice.textContent.includes("Volledige naam"));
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
    const topbar = must(root.querySelector(".app-topbar"), "topbar");
    assertEquals(rail.classList.contains("preview-rail--open"), true);
    assert(topbar.classList.contains("app-topbar--workspace"));
    assert(topbar.classList.contains("app-topbar--preview-open"));
    assertEquals(root.querySelector(".preview-toggle"), null);
    const close = must(
      rail.querySelector(".preview-rail__close"),
      "sluitknop",
    );
    assertEquals(close.getAttribute("aria-label"), "Sluiten");
    focusIn(close);
    await clickIn(close);
    assertEquals(rail.classList.contains("preview-rail--open"), false);
    assert(topbar.classList.contains("app-topbar--workspace"));
    assert(!topbar.classList.contains("app-topbar--preview-open"));
    const toggle = must(root.querySelector(".preview-toggle"), "voorbeeldknop");
    assertEquals(toggle.getAttribute("aria-expanded"), "false");
    assert(focusedInHarness() === toggle);
    await clickIn(toggle);
    assertEquals(rail.classList.contains("preview-rail--open"), true);
    assert(topbar.classList.contains("app-topbar--preview-open"));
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

Deno.test("preact wizard shell: filling required fields shows completion after leaving the active step", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await fillName(root);

  const activeContact = railButtons(root)[0];
  assertEquals(railStatusIcon(activeContact), null);
  assertEquals(
    activeContact.querySelector(".rail-step__number")?.textContent,
    "1",
  );
  assertEquals(
    activeContact.getAttribute("aria-label"),
    "Contactgegevens — verplichte velden ingevuld",
  );
  assertEquals(root.querySelectorAll(".rail-step__status").length, 0);

  await clickIn(navButtons(root)[1]);
  await flushEffects();

  const completedContact = railButtons(root)[0];
  assertEquals(railStatusIcon(completedContact), CHECK_ICON_PATH);
  assertEquals(completedContact.querySelector(".rail-step__number"), null);
  assertEquals(root.querySelectorAll(".rail-step__status").length, 1);
});

Deno.test("preact wizard shell: filling every field shows the circle-check after leaving the active step", async () => {
  const { root } = renderWizard();
  await flushEffects();
  await fillName(root);
  await clickIn(navButtons(root)[1]);
  await typeIn(must(firstField(root), "samenvattingveld"), "Over mijzelf.");
  await flushEffects();

  const activeProfile = railButtons(root)[1];
  assertEquals(railStatusIcon(activeProfile), null);
  assertEquals(
    activeProfile.querySelector(".rail-step__number")?.textContent,
    "2",
  );
  assertEquals(
    activeProfile.getAttribute("aria-label"),
    "Profiel — alle velden ingevuld",
  );
  assertEquals(
    railStatusIcon(railButtons(root)[0]),
    CHECK_ICON_PATH,
  );
  assertEquals(root.querySelectorAll(".rail-step__status").length, 1);

  await clickIn(navButtons(root)[1]);
  await flushEffects();

  const completedProfile = railButtons(root)[1];
  assertEquals(railStatusIcon(completedProfile), CHECK_ICON_PATH);
  assertEquals(completedProfile.querySelector(".rail-step__number"), null);
  assertEquals(root.querySelectorAll(".rail-step__status").length, 2);
});
