import { DOM_EVENT } from "./constants/dom-events.ts";
import { isError } from "./guards.ts";
import { clearConcept, loadConcept } from "./session.ts";
import { QID } from "./constants/qids.ts";
import { MIME_PNG } from "./constants/media.ts";
import type { BrowserWindow } from "./types/desktop.ts";
import type { JsRunner, Recorder } from "./types/selftest.ts";

const SELFTEST_NAME = "Selftest Persoon";
const WIZARD_TIMEOUT_TRIES = 60;
const STEP_RETRY_LIMIT = 8;
const EDUCATION_YEAR_SELECTOR = "#veld-education-0-year";
const STEP_RAIL_SELECTOR = ".step-rail";

const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function runInWebview(win: BrowserWindow): JsRunner {
  return async (code) => {
    try {
      const result = await win.executeJs(code);
      if (result && typeof result === "object" && "ok" in result) {
        const wrapped = result as { ok: boolean; value?: unknown };
        return wrapped.ok ? wrapped.value : `fout: ${String(wrapped.value)}`;
      }
      return result;
    } catch (error) {
      return `fout: ${isError(error) ? error.message : String(error)}`;
    }
  };
}

async function screenTitle(js: JsRunner): Promise<unknown> {
  return await js(
    `document.querySelector(".screen-title")?.textContent ?? null`,
  );
}

async function waitForWizard(js: JsRunner): Promise<void> {
  for (let poging = 0; poging < WIZARD_TIMEOUT_TRIES; poging++) {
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
    const veld = document.querySelector("#veld-basics-name");
    if (!veld) return false;
    veld.value = ${JSON.stringify(name)};
    veld.dispatchEvent(new Event(${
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

async function checkTransport(js: JsRunner, record: Recorder): Promise<void> {
  record("transport", await js(`typeof globalThis.bindings`));
  record("titel", await screenTitle(js));
}

async function checkContactStep(
  js: JsRunner,
  record: Recorder,
): Promise<void> {
  await fillName(js, SELFTEST_NAME);
  await sleep(1000);
  record(
    "naam ingevuld",
    await js(`document.querySelector("#veld-basics-name")?.value ?? null`),
  );
  await uploadPhoto(js);
  await sleep(1500);
  record(
    "foto-preview",
    await js(`!!document.querySelector(".photo-preview img")`),
  );
  record(
    "foto-toast",
    await js(`document.querySelector("#toast")?.textContent ?? ""`),
  );
  await clickFilledButton(js);
  await sleep(800);
  record("titel na volgende", await screenTitle(js));
}

async function checkTabStops(js: JsRunner, record: Recorder): Promise<void> {
  record("titel profiel", await screenTitle(js));
  record(
    "elementen zonder tabindex",
    await js(`JSON.stringify([...document.querySelectorAll(
      "button, summary, a[href], input[type=checkbox], input[type=radio]"
    )].filter((el) => el.getAttribute("tabindex") === null)
      .map((el) => el.tagName.toLowerCase() + ":" + (el.textContent ?? "").trim().slice(0, 24)))`),
  );
  record(
    "profiel focusbaar in webkit",
    await js(`JSON.stringify({
      textarea: document.querySelector("textarea")?.tagName ?? null,
      vorige: [...document.querySelectorAll(".topbar-nav button, .step-footer button")].map((b) => b.getAttribute("tabindex")),
    })`),
  );
}

async function checkWorkStep(js: JsRunner, record: Recorder): Promise<void> {
  await clickFilledButton(js);
  await sleep(500);
  record("titel werkervaring", await screenTitle(js));
  await clickButtonWithText(js, "Werkervaring toevoegen");
  await sleep(600);
  record(
    "datumpicker aanwezig",
    await js(`Boolean(document.querySelector('input[type="date"]'))`),
  );
}

async function checkLayout(js: JsRunner, record: Recorder): Promise<void> {
  record(
    "layout: rail links",
    await js(`JSON.stringify({
      richting: getComputedStyle(document.querySelector("${STEP_RAIL_SELECTOR}")).flexDirection,
      positie: getComputedStyle(document.querySelector("${STEP_RAIL_SELECTOR}")).position,
      kolommen: getComputedStyle(document.querySelector(".shell")).gridTemplateColumns,
    })`),
  );
  record(
    "stapnavigatie",
    await js(
      `JSON.stringify([...document.querySelectorAll(".rail-step")].map((b) => b.querySelector(".rail-step__title")?.textContent ?? b.textContent))`,
    ),
  );
  await clickRailStep(js, "Contactgegevens");
  await sleep(500);
  record("titel na stapnavigatie", await screenTitle(js));
  await clickRailStep(js, "Opleiding");
  await sleep(500);
}

async function checkEducationFields(
  js: JsRunner,
  record: Recorder,
): Promise<void> {
  await clickButtonWithText(js, "Opleiding toevoegen");
  await sleep(600);
  record(
    "opleidingsvelden",
    await js(`JSON.stringify([
      Boolean(document.querySelector("#veld-education-0-institution")),
      Boolean(document.querySelector("#veld-education-0-studyType")),
      Boolean(document.querySelector("${EDUCATION_YEAR_SELECTOR}")),
      Boolean(document.querySelector("input[name='radio-education-0-diploma']")),
    ])`),
  );
  record(
    "jaarveld",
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
  record("titel opleiding", await screenTitle(js));
  await checkLayout(js, record);
  await checkEducationFields(js, record);
  await checkRects(js, record);
}

async function checkSkillsStep(js: JsRunner, record: Recorder): Promise<void> {
  await clickFilledButton(js);
  await sleep(500);
  record("titel vaardigheden", await screenTitle(js));
  record(
    "vaardigheden is tekstveld",
    await js(`document.querySelector("#veld-skills")?.tagName ?? null`),
  );
}

async function checkShutdownScreen(
  js: JsRunner,
  record: Recorder,
): Promise<void> {
  await js(`globalThis.cvShutdown?.()`);
  await sleep(600);
  record("afsluitscherm", await screenTitle(js));
  record(
    "afsluitknoppen",
    await js(
      `JSON.stringify([...document.querySelectorAll(".actions button")].map((b) => b.textContent))`,
    ),
  );
  await clickButtonWithText(js, "Terug");
  await sleep(600);
  record("na terug", await screenTitle(js));
}

async function waitForPreview(js: JsRunner): Promise<void> {
  for (let poging = 0; poging < STEP_RETRY_LIMIT; poging++) {
    const titel = String(await screenTitle(js));
    if (titel.includes("Controleer")) return;
    await clickFilledButton(js);
    await sleep(500);
  }
}

async function readPreviewFrame(js: JsRunner): Promise<unknown> {
  return await js(`(() => {
      const frame = document.querySelector("iframe");
      if (!frame) return "geen iframe";
      const src = frame.getAttribute("src") ?? "";
      let inhoud = "onbekend";
      try {
        inhoud = String(frame.contentDocument?.contentType ?? "geen contentDocument");
      } catch (error) {
        inhoud = "niet toegankelijk";
      }
      return JSON.stringify({ src: src.slice(0, 5), inhoud });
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
    "melding",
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
  const stappen: Array<[string, unknown]> = [];
  const record: Recorder = (naam, waarde) => stappen.push([naam, waarde]);

  try {
    await waitForWizard(js);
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
      JSON.stringify(Object.fromEntries(stappen), null, 2),
    );
  }
}
