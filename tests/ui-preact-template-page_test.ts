import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import {
  checkedOf,
  checkIn,
  clickIn,
  createPreactDocument,
  flushEffects,
  inputValue,
  renderInto,
} from "./preact-harness.ts";
import { createSessionController } from "../src/application/session-controller.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { TEMPLATE_ID, TEMPLATE_IDS } from "../src/constants/templates.ts";
import { PALETTE_ICON_PATH } from "../src/constants/icons.ts";
import { defaultQuestions } from "../src/questions.ts";
import { Wizard } from "../src/ui-preact/wizard.tsx";
import { contactStepIndex } from "../src/ui-preact/wizard-state.ts";

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt`);
  return element;
}

async function renderWizard() {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: "template-test",
    locale: DUTCH_LOCALE,
  });
  controller.startNewConcept();
  controller.goToStep(contactStepIndex(questions));
  const root = renderInto(
    createPreactDocument(),
    h(Wizard as never, { controller } as never) as never,
  );
  await flushEffects();
  return { controller, root };
}

function templateButton(root: Element): Element {
  return must(
    root.querySelector(".sidebar-template__button"),
    "sjabloonknop in de zijbalk",
  );
}

function titleOf(root: Element): string {
  return must(root.querySelector(".screen-title"), "titel").textContent;
}

function radiosIn(root: Element): Element[] {
  return [...root.querySelectorAll('input[type="radio"][name]')].filter((
    radio,
  ) =>
    TEMPLATE_IDS.includes(inputValue(radio as Element) as never)
  ) as Element[];
}

Deno.test("template: de knop staat in de zijbalk en heet Sjabloon", async () => {
  const { root } = await renderWizard();
  assert(templateButton(root).textContent.includes("Sjabloon"));
  assertEquals(
    templateButton(root).querySelector("path")?.getAttribute("d"),
    PALETTE_ICON_PATH,
  );
  assertEquals(
    root.querySelector(".app-topbar .sidebar-template-button"),
    null,
  );
});

Deno.test("template: de knop opent een sjabloonpagina met alle opties", async () => {
  const { root } = await renderWizard();
  await clickIn(templateButton(root));
  await flushEffects();

  assertEquals(titleOf(root), "Sjabloon");
  const radios = radiosIn(root);
  assertEquals(radios.map(inputValue), [...TEMPLATE_IDS]);
  assertEquals(
    radios.map(checkedOf),
    TEMPLATE_IDS.map((_, index) => index === 0),
  );
  assertEquals(
    templateButton(root).getAttribute("aria-current"),
    "page",
  );
});

Deno.test("template page: the open page uses the shared narrow measure", async () => {
  const { root } = await renderWizard();
  await clickIn(templateButton(root));
  await flushEffects();

  const main = must(root.querySelector("main.app-main"), "main content");
  const narrow = must(
    main.firstElementChild as Element | null,
    "narrow content",
  );
  assertEquals(narrow.classList.contains("narrow"), true);
  assertEquals(narrow.querySelector(".template-page") === null, false);
});

Deno.test("template: een keuze slaat het sjabloon op in het concept", async () => {
  const { controller, root } = await renderWizard();
  await clickIn(templateButton(root));
  await checkIn(radiosIn(root)[2], true);
  assertEquals(
    controller.snapshot().concept?.ui.templateId,
    TEMPLATE_ID.teal,
  );
});

Deno.test("template: terug brengt de gebruiker naar de vragen", async () => {
  const { root } = await renderWizard();
  await clickIn(templateButton(root));
  await clickIn(
    must(
      root.querySelector(".template-page__actions .outlined-button"),
      "terugknop",
    ),
  );
  await flushEffects();
  assertEquals(titleOf(root), "Contactgegevens");
});

Deno.test("template: een stap kiezen in de zijbalk sluit de pagina", async () => {
  const { root } = await renderWizard();
  await clickIn(templateButton(root));
  const steps = [...root.querySelectorAll(".app-sidebar .step-rail button")];
  await clickIn(must((steps[0] ?? null) as Element | null, "stap"));
  await flushEffects();
  assertEquals(root.querySelector(".template-page"), null);
});
