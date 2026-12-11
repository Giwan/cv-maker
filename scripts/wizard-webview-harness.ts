import { DOM_EVENT } from "../src/constants/dom-events.ts";
import { createHandlers, registerBindings } from "../src/bindings.ts";
import { ENV_VAR } from "../src/constants/environment.ts";
import { HARNESS_MARKER, HARNESS_TEXT } from "../src/constants/harness.ts";
import { START_COPY } from "../src/constants/start.ts";
import { browserWindowCtor } from "../src/desktop.ts";
import { readEnv } from "../src/env.ts";
import { assert, hasContent, isPresent, isRecord } from "../src/guards.ts";
import { WIZARD_HARNESS_NAME } from "../src/constants/harness.ts";
import type { BrowserWindow } from "../src/types/desktop.ts";
import type {
  HarnessOutcome,
  HarnessRound,
} from "../src/types/wizard-harness.ts";

const TIMEOUT_MS = 20000;
const POLL_MS = 250;
const SAVE_SETTLE_MS = 1000;
const PHASE_WAITING = "waiting";
const PHASE_READING = "reading";
const NAME_INPUT_ID = "veld-basics-name";

export function roundScript(): string {
  return `(() => {
    const root = document.getElementById("app");
    const diag = JSON.stringify({
      root: !!root,
      children: root ? root.childElementCount : -1,
      inputs: root ? root.querySelectorAll("input").length : -1,
      snippet: root ? root.innerHTML.slice(0, 200) : "",
    });
    const area = root && root.querySelector("#${NAME_INPUT_ID}");
    if (!area) {
      const startButton = root && Array.from(root.querySelectorAll("button"))
        .find((button) => button.textContent === ${
    JSON.stringify(START_COPY.newCardTitle)
  });
      if (startButton && !(window.__wizardHarness && window.__wizardHarness.started)) {
        window.__wizardHarness = { started: true };
        startButton.click();
      }
      return JSON.stringify({ phase: ${JSON.stringify(PHASE_WAITING)}, diag });
    }
    const text = ${JSON.stringify(HARNESS_TEXT)};
    const state = window.__wizardHarness || (window.__wizardHarness = { index: 0, started: true });
    if (state.index === undefined) state.index = 0;
    if (state.index < text.length) {
      if (state.index === 0) area.focus();
      const ch = text[state.index];
      area.value = area.value + ch;
      area.dispatchEvent(new InputEvent(${
    JSON.stringify(DOM_EVENT.input)
  }, { bubbles: true, inputType: "insertText", data: ch }));
      state.index += 1;
    }
    return JSON.stringify({
      phase: state.index < text.length ? "typing" : ${
    JSON.stringify(PHASE_READING)
  },
      value: area.value,
      active: document.activeElement === area,
      diag,
    });
  })()`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function unwrapExecution(raw: unknown): unknown {
  if (isRecord(raw) && "ok" in raw) {
    const wrapped = raw as { ok: boolean; value?: unknown };
    return wrapped.ok ? wrapped.value : null;
  }
  return raw;
}

function parseRound(raw: unknown): HarnessRound | null {
  const value = unwrapExecution(raw);
  if (typeof value !== "string" || !hasContent(value)) return null;
  try {
    return JSON.parse(value) as HarnessRound;
  } catch {
    return null;
  }
}

function evaluate(round: HarnessRound): HarnessOutcome {
  if (round.value !== HARNESS_TEXT) {
    return { ok: false, state: round, reason: "tekstwaarde klopt niet" };
  }
  if (round.active !== true) {
    return { ok: false, state: round, reason: "tekstveld heeft geen focus" };
  }
  return { ok: true, state: round };
}

async function pollWizard(win: BrowserWindow): Promise<HarnessOutcome> {
  const deadline = Date.now() + TIMEOUT_MS;
  let last: HarnessRound = { phase: PHASE_WAITING };
  while (Date.now() < deadline) {
    const round = parseRound(await win.executeJs(roundScript()));
    if (isPresent(round)) {
      last = round;
      if (round.phase === PHASE_READING && round.value === HARNESS_TEXT) {
        return evaluate(round);
      }
    }
    await sleep(POLL_MS);
  }
  return { ok: false, state: last, reason: "timeout" };
}

async function main(): Promise<void> {
  const ctor = browserWindowCtor();
  const url = readEnv(ENV_VAR.wizardHarnessUrl);
  assert(
    isPresent(ctor) && hasContent(url),
    "BrowserWindow of CV_WIZARD_HARNESS_URL ontbreekt.",
  );
  const win = new ctor({ title: WIZARD_HARNESS_NAME, width: 800, height: 600 });
  registerBindings(win, createHandlers());
  win.navigate(url);
  const outcome = await pollWizard(win);
  if (outcome.ok) await sleep(SAVE_SETTLE_MS);
  console.log(`${HARNESS_MARKER} ${JSON.stringify(outcome)}`);
  win.close();
  Deno.exit(outcome.ok ? 0 : 1);
}

if (import.meta.main) await main();
