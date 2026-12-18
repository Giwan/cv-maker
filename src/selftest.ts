import { DOM_EVENT } from "./constants/dom-events.ts";
import { DUTCH_LOCALE } from "./constants/locale.ts";
import { assert, isError, isPresent } from "./guards.ts";
import { resolveText } from "./locales.ts";
import { defaultQuestions } from "./questions.ts";
import { isGroup } from "./question-type.ts";
import { isJsExecutionEnvelope } from "./runtime/desktop/execute-js.ts";
import { clearConcept, loadConcept } from "./session.ts";
import { QID } from "./constants/qids.ts";
import { MIME_PNG } from "./constants/media.ts";
import { UI_NL_NL } from "./locales/ui-nl-NL.ts";
import type { BrowserWindow } from "./types/desktop.ts";
import type { Step } from "./types/questions.ts";
import type { JsRunner, Recorder } from "./types/selftest.ts";

const SELFTEST_NAME = "Self-test Person";
const WIZARD_TIMEOUT_TRIES = 60;
const STEP_RETRY_LIMIT = 8;
const START_RETRY_LIMIT = 8;
const NAME_INPUT_SELECTOR = "#veld-basics-name";
const EDUCATION_YEAR_SELECTOR = "#veld-education-0-year";
const STEP_RAIL_SELECTOR = ".step-rail";
const LOCALE_BINDING_RESULT_KEY = "__cvLocaleBindingResult";

const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const QUESTION_SET = defaultQuestions();

function requiredStep(id: string): Step {
  const step = QUESTION_SET.steps.find((candidate) => candidate.id === id);
  assert(isPresent(step), new Error(`Missing self-test step: ${id}`));
  return step;
}

function stepTitle(id: string): string {
  return resolveText(requiredStep(id).title, DUTCH_LOCALE);
}

function groupAddLabel(stepId: string): string {
  const group = requiredStep(stepId).questions.find((question) =>
    isGroup(question.type)
  );
  assert(isPresent(group), new Error(`Missing self-test group: ${stepId}`));
  return resolveText(group.addLabel, DUTCH_LOCALE);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function runInWebview(win: BrowserWindow): JsRunner {
  return async (code) => {
    try {
      const result = await win.executeJs(code);
      if (isJsExecutionEnvelope(result)) {
        return result.ok ? result.value : `error: ${String(result.value)}`;
      }
      return result;
    } catch (error) {
      return `error: ${isError(error) ? error.message : String(error)}`;
    }
  };
}

async function screenTitle(js: JsRunner): Promise<unknown> {
  return await js(
    `document.querySelector(".screen-title")?.textContent ?? null`,
  );
}

async function waitForWizard(js: JsRunner): Promise<void> {
  for (let attempt = 0; attempt < WIZARD_TIMEOUT_TRIES; attempt++) {
    if (await js(`!!document.querySelector(".topbar-nav")`) === true) return;
    await sleep(200);
  }
}

async function clickFilledButton(js: JsRunner): Promise<void> {
  await js(`document.querySelector(".topbar-nav .filled-button")?.click()`);
}

async function clickButtonWithText(js: JsRunner, text: string): Promise<void> {
  await js(
    `[...document.querySelectorAll("button")].find((b) => b.textContent.includes(${
      JSON.stringify(text)
    }))?.click()`,
  );
}

async function clickRailStep(js: JsRunner, title: string): Promise<void> {
  await js(
    `[...document.querySelectorAll(".rail-step")].find((b) => b.querySelector(".rail-step__title")?.textContent === ${
      JSON.stringify(title)
    })?.click()`,
  );
}

async function fillName(js: JsRunner, name: string): Promise<void> {
  await js(`(() => {
    const field = document.querySelector("${NAME_INPUT_SELECTOR}");
    if (!field) return false;
    field.value = ${JSON.stringify(name)};
    field.dispatchEvent(new Event(${
    JSON.stringify(DOM_EVENT.input)
  }, { bubbles: true }));
    return true;
  })()`);
}

async function uploadPhoto(js: JsRunner): Promise<void> {
  await js(`(() => {
    const bin = atob(${JSON.stringify(TINY_PNG_BASE64)});
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const file = new File([bytes], "selftest.png", { type: ${
    JSON.stringify(MIME_PNG)
  } });
    const dt = new DataTransfer();
    dt.items.add(file);
    const input = document.querySelector("#foto-basics-photo");
    if (!input) return false;
    input.files = dt.files;
    input.dispatchEvent(new Event(${
    JSON.stringify(DOM_EVENT.change)
  }, { bubbles: true }));
    return true;
  })()`);
}

async function nameInputPresent(js: JsRunner): Promise<boolean> {
  return await js(
    `Boolean(document.querySelector("${NAME_INPUT_SELECTOR}"))`,
  ) === true;
}

async function clickStartCard(js: JsRunner): Promise<void> {
  await js(
    `[...document.querySelectorAll("button")].find((button) => button.textContent === ${
      JSON.stringify(UI_NL_NL.start.newCardTitle)
    })?.click()`,
  );
}

async function openWizard(js: JsRunner): Promise<void> {
  for (let attempt = 0; attempt < START_RETRY_LIMIT; attempt++) {
    if (await nameInputPresent(js)) return;
    await clickStartCard(js);
    await sleep(250);
  }
}

async function checkUiLocaleBinding(js: JsRunner): Promise<unknown> {
  const key = JSON.stringify(LOCALE_BINDING_RESULT_KEY);
  const locale = JSON.stringify(DUTCH_LOCALE);
  await js(`globalThis[${key}] = null;
    Promise.resolve(globalThis.bindings?.setUiLocale?.({ locale: ${locale} }))
      .then((result) => { globalThis[${key}] = result?.ok === true; })
      .catch(() => { globalThis[${key}] = false; });
    true`);
  await sleep(500);
  return await js(`globalThis[${key}] === true`);
}

async function checkTransport(js: JsRunner, record: Recorder): Promise<void> {
  record("transport", await js(`typeof globalThis.bindings`));
  record("ui locale binding", await checkUiLocaleBinding(js));
  record("title", await screenTitle(js));
}

async function checkContactStep(
  js: JsRunner,
  record: Recorder,
): Promise<void> {
  await fillName(js, SELFTEST_NAME);
  await sleep(1000);
  record(
    "name filled",
    await js(`document.querySelector("${NAME_INPUT_SELECTOR}")?.value ?? null`),
  );
  await uploadPhoto(js);
  await sleep(1500);
  record(
    "photo preview",
    await js(`!!document.querySelector(".photo-preview img")`),
  );
  record(
    "photo toast",
    await js(`document.querySelector("#toast")?.textContent ?? ""`),
  );
  await clickFilledButton(js);
  await sleep(800);
  record("title after next", await screenTitle(js));
}

async function checkTabStops(js: JsRunner, record: Recorder): Promise<void> {
  record("profile title", await screenTitle(js));
  record(
    "elements without tabindex",
    await js(`JSON.stringify([...document.querySelectorAll(
      "button, summary, a[href], input[type=checkbox], input[type=radio]"
    )].filter((el) => el.getAttribute("tabindex") === null)
      .map((el) => el.tagName.toLowerCase() + ":" + (el.textContent ?? "").trim().slice(0, 24)))`),
  );
  record(
    "profile focusable in webkit",
    await js(`JSON.stringify({
      textarea: document.querySelector("textarea")?.tagName ?? null,
      previous: [...document.querySelectorAll(".topbar-nav button, .step-footer button")].map((b) => b.getAttribute("tabindex")),
    })`),
  );
}

async function checkWorkStep(js: JsRunner, record: Recorder): Promise<void> {
  await clickFilledButton(js);
  await sleep(500);
  record("work title", await screenTitle(js));
  await clickButtonWithText(js, groupAddLabel("werk"));
  await sleep(600);
  record(
    "date picker present",
    await js(`Boolean(document.querySelector('input[type="date"]'))`),
  );
}

async function checkLayout(js: JsRunner, record: Recorder): Promise<void> {
  record(
    "layout: rail left",
    await js(`JSON.stringify((() => {
      const style = (selector) => {
        const element = document.querySelector(selector);
        return element ? getComputedStyle(element) : null;
      };
      return {
        direction: style("${STEP_RAIL_SELECTOR}")?.flexDirection ?? null,
        position: style("${STEP_RAIL_SELECTOR}")?.position ?? null,
        mainLayout: style(".app-body")?.display ?? null,
      };
    })())`),
  );
  record(
    "step navigation",
    await js(
      `JSON.stringify([...document.querySelectorAll(".rail-step")].map((b) => b.querySelector(".rail-step__title")?.textContent ?? b.textContent))`,
    ),
  );
  await clickRailStep(js, stepTitle("contact"));
  await sleep(500);
  record("title after step navigation", await screenTitle(js));
  await clickRailStep(js, stepTitle("opleiding"));
  await sleep(500);
}

async function checkEducationFields(
  js: JsRunner,
  record: Recorder,
): Promise<void> {
  await clickButtonWithText(js, groupAddLabel("opleiding"));
  await sleep(600);
  record(
    "education fields",
    await js(`JSON.stringify([
      Boolean(document.querySelector("#veld-education-0-institution")),
      Boolean(document.querySelector("#veld-education-0-studyType")),
      Boolean(document.querySelector("${EDUCATION_YEAR_SELECTOR}")),
      Boolean(document.querySelector("input[name='radio-education-0-diploma']")),
    ])`),
  );
  record(
    "year field",
    await js(`JSON.stringify({
      type: document.querySelector("${EDUCATION_YEAR_SELECTOR}")?.getAttribute("type"),
      inputmode: document.querySelector("${EDUCATION_YEAR_SELECTOR}")?.getAttribute("inputmode"),
      maxlength: document.querySelector("${EDUCATION_YEAR_SELECTOR}")?.getAttribute("maxlength"),
    })`),
  );
}

async function checkRects(js: JsRunner, record: Recorder): Promise<void> {
  record(
    "rects",
    await js(`JSON.stringify((() => {
      const q = (sel) => document.querySelector(sel);
      const r = (el) => el ? { x: Math.round(el.getBoundingClientRect().left), y: Math.round(el.getBoundingClientRect().top), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) } : null;
      return {
        rail: r(q("${STEP_RAIL_SELECTOR}")),
        content: r(q(".content")),
        cards: r(q(".cards")),
        card: r(q(".card")),
        head: r(q(".card-head")),
        title: r(q(".card-title")),
        field: r(q(".card .field")),
        input: r(q(".card .field input")),
        group: r(q(".group-instance")),
        groupHead: r(q(".group-instance-head")),
      };
    })())`),
  );
}

async function checkEducationStep(
  js: JsRunner,
  record: Recorder,
): Promise<void> {
  await clickFilledButton(js);
  await sleep(500);
  record("education title", await screenTitle(js));
  await checkLayout(js, record);
  await checkEducationFields(js, record);
  await checkRects(js, record);
}

async function checkSkillsStep(js: JsRunner, record: Recorder): Promise<void> {
  await clickFilledButton(js);
  await sleep(500);
  record("skills title", await screenTitle(js));
  record(
    "skills is text field",
    await js(`document.querySelector("#veld-skills")?.tagName ?? null`),
  );
}

async function checkShutdownScreen(
  js: JsRunner,
  record: Recorder,
): Promise<void> {
  await js(`globalThis.cvShutdown?.()`);
  await sleep(600);
  record("shutdown screen", await screenTitle(js));
  record(
    "shutdown buttons",
    await js(
      `JSON.stringify([...document.querySelectorAll(".actions button")].map((b) => b.textContent))`,
    ),
  );
  await clickButtonWithText(js, UI_NL_NL.shutdown.backLabel);
  await sleep(600);
  record("after back", await screenTitle(js));
}

async function waitForPreview(js: JsRunner): Promise<void> {
  for (let attempt = 0; attempt < STEP_RETRY_LIMIT; attempt++) {
    const title = String(await screenTitle(js));
    if (title.includes(UI_NL_NL.preview.title)) return;
    await clickFilledButton(js);
    await sleep(500);
  }
}

async function readPreviewFrame(js: JsRunner): Promise<unknown> {
  return await js(`(() => {
      const frame = document.querySelector("iframe");
      if (!frame) return "missing iframe";
      const src = frame.getAttribute("src") ?? "";
      let contents = "unknown";
      try {
        contents = String(frame.contentDocument?.contentType ?? "missing contentDocument");
      } catch (error) {
        contents = "inaccessible";
      }
      return JSON.stringify({ src: src.slice(0, 5), contents });
    })()`);
}

async function checkPreviewScreen(
  js: JsRunner,
  record: Recorder,
): Promise<void> {
  await waitForPreview(js);
  await sleep(1500);
  record("preview", await screenTitle(js));
  record(
    "notice",
    await js(`document.querySelector(".notice")?.textContent?.trim() ?? null`),
  );
  record("pdf in iframe", await readPreviewFrame(js));
}

async function cleanupOwnConcept(): Promise<void> {
  const concept = await loadConcept().catch(() => null);
  if (concept?.answers?.[QID.name] === SELFTEST_NAME) {
    await clearConcept().catch(() => {});
  }
}

export async function runSmokeTest(win: BrowserWindow): Promise<void> {
  const js = runInWebview(win);
  const steps: Array<[string, unknown]> = [];
  const record: Recorder = (name, value) => steps.push([name, value]);

  try {
    await waitForWizard(js);
    await openWizard(js);
    await checkTransport(js, record);
    await checkContactStep(js, record);
    await checkTabStops(js, record);
    await checkWorkStep(js, record);
    await checkEducationStep(js, record);
    await checkSkillsStep(js, record);
    await checkShutdownScreen(js, record);
    await checkPreviewScreen(js, record);
  } finally {
    await cleanupOwnConcept();
    console.log(
      "SELFTEST",
      JSON.stringify(Object.fromEntries(steps), null, 2),
    );
  }
}
