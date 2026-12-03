import {
  activeInHarness,
  clickElement,
  conceptFixture,
  createAppProbe,
  flushMicrotasks,
  must,
  startWizard,
} from "./char-ui-fixtures.ts";
import { assert, assertEquals } from "./assert.ts";

const probe = await createAppProbe({
  saveConcept: () => null,
  renderPdf: () => ({ bytes: new Uint8Array([1, 2]), pageCount: 1 }),
  exportSession: () => ({ path: "/tmp/cv.pdf" }),
});

const app = () => must(probe.doc.getElementById("app"), "app");
const state = () => probe.ctx.state as Record<string, unknown>;
const screens = () => probe.ctx.SCREEN as Record<string, string>;

const navButtons = () => [...app().querySelectorAll(".wizard-nav button")];
const railButtons = () => [...app().querySelectorAll(".rail-step")];

const savePayloads = () =>
  probe.api.calls.filter((call) => call.name === "saveConcept").map((
    call,
  ) => call.payload as { ui: { lastStepId: string } });

const goToStep = async (index: number) => {
  const screensApi = probe.globals.cvAppScreens as {
    goToStep: (ctx: unknown, index: number) => Promise<void>;
  };
  await screensApi.goToStep(probe.ctx, index);
  await flushMicrotasks();
};

function freshWizard(filled = true) {
  probe.api.calls.length = 0;
  const concept = filled
    ? conceptFixture({ answers: { "basics.name": "Giwan" } })
    : conceptFixture();
  startWizard(probe, concept);
}

Deno.test("wizard render: rail lists all steps with aria-current on the active step", () => {
  freshWizard();
  const rail = railButtons();
  assertEquals(rail.length, 3);
  assertEquals(rail[0].getAttribute("aria-current"), "step");
  assertEquals(rail[1].getAttribute("aria-current"), null);
  assert(rail[0].textContent.includes("Basis"));
  assertEquals(
    app().querySelector('nav[aria-label="Stappen"]') !== null,
    true,
  );
});

Deno.test("wizard render: progressbar exposes min, max, now and a dutch step label", () => {
  freshWizard();
  const bar = must(app().querySelector('[role="progressbar"]'), "voortgang");
  assertEquals(bar.getAttribute("aria-valuemin"), "0");
  assertEquals(bar.getAttribute("aria-valuemax"), "100");
  assertEquals(bar.getAttribute("aria-valuenow"), "33");
  assertEquals(bar.getAttribute("aria-valuetext"), "Stap 1 van 3");
  assertEquals(app().querySelector(".step-count")?.textContent, "Stap 1 van 3");
});

Deno.test("wizard render: focus lands on the screen title after render", () => {
  freshWizard();
  const active = activeInHarness();
  assert(active);
  assertEquals(active?.getAttribute("class"), "screen-title");
  assertEquals(active?.getAttribute("tabindex"), "-1");
});

Deno.test("wizard render: Vorige is disabled on the first step, Volgende is enabled", () => {
  freshWizard();
  const [previous, next] = navButtons();
  assertEquals(previous.hasAttribute("disabled"), true);
  assertEquals(next.hasAttribute("disabled"), false);
  assertEquals(next.textContent, "Volgende");
});

Deno.test("wizard navigation: Volgende saves first and then advances the step", async () => {
  freshWizard();
  clickElement(navButtons()[1]);
  await flushMicrotasks();
  assertEquals(probe.api.calls[0]?.name, "saveConcept");
  assertEquals(state().stepIndex, 1);
  assertEquals(state().screen, screens().wizard);
});

Deno.test("wizard navigation: current behaviour - the saved lastStepId is the step you leave, not the step you enter", async () => {
  freshWizard();
  clickElement(navButtons()[1]);
  await flushMicrotasks();
  const saved = savePayloads();
  assertEquals(saved.length, 1);
  assertEquals(saved[0].ui.lastStepId, "stap-1");
});

Deno.test("wizard navigation: goToStep clamps indexes below zero and beyond the last step", async () => {
  freshWizard();
  await goToStep(-5);
  assertEquals(state().stepIndex, 0);
  await goToStep(99);
  assertEquals(state().stepIndex, 2);
});

Deno.test("wizard navigation: rail buttons jump straight to their step", async () => {
  freshWizard();
  clickElement(railButtons()[1]);
  await flushMicrotasks();
  assertEquals(state().stepIndex, 1);
  assertEquals(railButtons()[1].getAttribute("aria-current"), "step");
});

Deno.test("wizard navigation: current behaviour - validation never blocks progression, even with required empty fields", async () => {
  freshWizard(false);
  clickElement(navButtons()[1]);
  await flushMicrotasks();
  assertEquals(state().stepIndex, 1);
  const concept = state().concept as { answers: Record<string, unknown> };
  assertEquals(concept.answers, {});
});

Deno.test("wizard navigation: current behaviour - the empty final step counts as a step so the next button never reads 'Naar de preview'", async () => {
  freshWizard();
  await goToStep(1);
  assertEquals(navButtons()[1].textContent, "Volgende");
});

Deno.test("wizard navigation: stepping onto the empty final step renders the preview with an iframe", async () => {
  freshWizard();
  await goToStep(1);
  probe.api.calls.length = 0;
  clickElement(navButtons()[1]);
  await flushMicrotasks();
  const frame = app().querySelector("iframe.preview-frame");
  assert(frame);
  assert(String(frame?.getAttribute("src")).startsWith("blob:"));
  const renderCalls = probe.api.calls.filter((call) =>
    call.name === "renderPdf"
  );
  assertEquals(renderCalls.length, 1);
});

Deno.test("wizard navigation: one page preview shows the ok notice", async () => {
  freshWizard();
  await goToStep(2);
  assert(app().querySelector(".notice--ok"));
  assert(
    app().textContent.includes("Je cv past op één pagina."),
  );
});

Deno.test("wizard resume: stepIndexFor maps a stored lastStepId to its index and unknown ids to zero", () => {
  const stepIndexFor = probe.ctx.stepIndexFor as (
    concept: unknown,
  ) => number;
  assertEquals(stepIndexFor(conceptFixture()), 0);
  assertEquals(
    stepIndexFor(conceptFixture({ ui: { lastStepId: "stap-2" } })),
    1,
  );
  assertEquals(
    stepIndexFor(conceptFixture({ ui: { lastStepId: "verdwenen" } })),
    0,
  );
  assertEquals(stepIndexFor(null), 0);
});

Deno.test("done screen: without questions or concept the done screen renders instead of loading", () => {
  freshWizard();
  state().concept = null;
  state().screen = screens().done;
  state().savedPath = "/tmp/cv.pdf";
  probe.render();
  assert(app().textContent.includes("Klaar"));
  assertEquals(app().querySelector(".path")?.textContent, "/tmp/cv.pdf");
});

Deno.test("loading screen: without questions and not done the loading text renders", () => {
  freshWizard();
  state().questions = null;
  state().concept = null;
  state().screen = screens().loading;
  probe.render();
  assertEquals(
    app().querySelector(".loading")?.textContent,
    "Bezig met laden…",
  );
});

Deno.test("wizard navigation: scrollTo is called with top zero after each step change", async () => {
  const scrolls: unknown[] = [];
  probe.globals.scrollTo = (options: unknown) => scrolls.push(options);
  freshWizard();
  await goToStep(1);
  assertEquals(scrolls, [{ top: 0 }]);
});
