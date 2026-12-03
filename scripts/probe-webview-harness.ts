import { createHandlers, registerBindings } from "../src/bindings.ts";
import { ENV_VAR } from "../src/constants/environment.ts";
import {
  PROBE_COPY,
  PROBE_HARNESS_MARKER,
  PROBE_HARNESS_TEXT,
  PROBE_ROOT_ID,
} from "../src/constants/probe.ts";
import { START_COPY } from "../src/constants/start.ts";
import { browserWindowCtor } from "../src/desktop.ts";
import { readEnv } from "../src/env.ts";
import { hasContent, isPresent, isRecord } from "../src/guards.ts";
import type { BrowserWindow } from "../src/types/desktop.ts";
import type {
  ProbeHarnessOutcome,
  ProbeRound,
} from "../src/types/probe-harness.ts";

const TIMEOUT_MS = 20000;
const POLL_MS = 250;
const SAVE_SETTLE_MS = 1000;
const PHASE_WAITING = "waiting";
const PHASE_READING = "reading";

export function roundScript(): string {
  return `(() => {
    const root = document.getElementById(${JSON.stringify(PROBE_ROOT_ID)});
    const diag = JSON.stringify({
      root: !!root,
      children: root ? root.childElementCount : -1,
      inputs: root ? root.querySelectorAll("input").length : -1,
      html: root ? root.innerHTML.length : -1,
      snippet: root ? root.innerHTML.slice(0, 200) : "",
    });
    const area = root && root.querySelector('input[type="text"]');
    if (!area) {
      const startButton = root && Array.from(root.querySelectorAll("button"))
        .find((button) => button.textContent === ${
    JSON.stringify(START_COPY.newLabel)
  });
      if (startButton && !(window.__probeHarness && window.__probeHarness.started)) {
        window.__probeHarness = { started: true };
        startButton.click();
      }
      return JSON.stringify({ phase: ${JSON.stringify(PHASE_WAITING)}, diag });
    }
    const text = ${JSON.stringify(PROBE_HARNESS_TEXT)};
    const state = window.__probeHarness || (window.__probeHarness = { index: 0, started: true });
    if (state.index === undefined) state.index = 0;
    const ddText = (i) => {
      const dd = root.querySelectorAll("dd")[i];
      return dd ? dd.textContent : "";
    };
    const revisionText = () => ddText(0);
    if (state.initialRevision === undefined) state.initialRevision = revisionText();
    if (state.index < text.length) {
      if (state.index === 0) area.focus();
      const ch = text[state.index];
      area.value = area.value + ch;
      area.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: ch }));
      state.index += 1;
    }
    return JSON.stringify({
      phase: state.index < text.length ? "typing" : ${
    JSON.stringify(PHASE_READING)
  },
      value: area.value,
      revision: ddText(0),
      presence: ddText(1),
      active: document.activeElement === area,
      initialRevision: state.initialRevision,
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

function parseRound(raw: unknown): ProbeRound | null {
  const value = unwrapExecution(raw);
  if (typeof value !== "string" || !hasContent(value)) return null;
  try {
    return JSON.parse(value) as ProbeRound;
  } catch {
    return null;
  }
}

function expectedRevision(round: ProbeRound): string {
  const initial = Number(round.initialRevision ?? "0");
  return String(initial + PROBE_HARNESS_TEXT.length);
}

function evaluate(round: ProbeRound): ProbeHarnessOutcome {
  if (round.value !== PROBE_HARNESS_TEXT) {
    return { ok: false, state: round, reason: "tekstwaarde klopt niet" };
  }
  if (round.presence !== PROBE_COPY.yes) {
    return { ok: false, state: round, reason: "antwoord-presence klopt niet" };
  }
  if (round.revision !== expectedRevision(round)) {
    return { ok: false, state: round, reason: "revisie klopt niet" };
  }
  if (round.active !== true) {
    return { ok: false, state: round, reason: "tekstveld heeft geen focus" };
  }
  return { ok: true, state: round };
}

async function pollProbe(win: BrowserWindow): Promise<ProbeHarnessOutcome> {
  const deadline = Date.now() + TIMEOUT_MS;
  let last: ProbeRound = { phase: PHASE_WAITING };
  while (Date.now() < deadline) {
    const round = parseRound(await win.executeJs(roundScript()));
    if (isPresent(round)) {
      last = round;
      if (
        round.phase === PHASE_READING && round.value === PROBE_HARNESS_TEXT &&
        round.revision === expectedRevision(round)
      ) {
        return evaluate(round);
      }
    }
    await sleep(POLL_MS);
  }
  return { ok: false, state: last, reason: "timeout" };
}

async function main(): Promise<void> {
  const ctor = browserWindowCtor();
  const url = readEnv(ENV_VAR.probeHarnessUrl);
  if (!isPresent(ctor) || !hasContent(url)) {
    throw new Error("BrowserWindow of CV_PROBE_HARNESS_URL ontbreekt.");
  }
  const win = new ctor({ title: "probe-harness", width: 800, height: 600 });
  registerBindings(win, createHandlers());
  win.navigate(url);
  const outcome = await pollProbe(win);
  if (outcome.ok) await sleep(SAVE_SETTLE_MS);
  console.log(`${PROBE_HARNESS_MARKER} ${JSON.stringify(outcome)}`);
  win.close();
  Deno.exit(outcome.ok ? 0 : 1);
}

if (import.meta.main) await main();
