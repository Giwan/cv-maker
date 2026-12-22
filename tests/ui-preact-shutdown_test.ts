import type { Element } from "deno-dom";
import { h } from "preact";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { closeApplication } from "../src/application/shutdown-close.ts";
import {
  createBindingsShutdownPort,
} from "../src/runtime/desktop/bindings-shutdown-port.ts";
import type { ShutdownCloseDeps } from "../src/types/ui/shutdown.ts";
import { ShutdownScreen } from "../src/ui-preact/shutdown-screen.tsx";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  focusedInHarness,
  renderInto,
} from "./preact-harness.ts";

type Call = { kind: string; clear?: boolean };

function depsFixture(overrides: Partial<ShutdownCloseDeps> = {}) {
  const calls: Call[] = [];
  const deps: ShutdownCloseDeps = {
    saveNow: () => {
      calls.push({ kind: "saveNow" });
      return Promise.resolve();
    },
    clearStoredConcept: () => {
      calls.push({ kind: "clear" });
      return Promise.resolve();
    },
    close: (clear) => {
      calls.push({ kind: "close", clear });
      return Promise.resolve();
    },
    confirmQuestion: UI_NL_NL.shutdown.confirmQuestion,
    ...overrides,
  };
  return { calls, deps };
}

function kinds(calls: Call[]): string[] {
  return calls.map((call) => call.kind);
}

Deno.test("shutdown flow: wiping saves first, clears through the port and closes with clear", async () => {
  const { calls, deps } = depsFixture();
  const result = await closeApplication(deps, true);
  assertEquals(kinds(calls), ["saveNow", "clear", "close"]);
  assertEquals(calls[2].clear, true);
  assertEquals(result, {
    closed: true,
    clear: true,
    usedFallback: false,
    cause: null,
  });
});

Deno.test("shutdown flow: keeping saves first and closes without clearing", async () => {
  const { calls, deps } = depsFixture();
  const result = await closeApplication(deps, false);
  assertEquals(kinds(calls), ["saveNow", "close"]);
  assertEquals(calls[1].clear, false);
  assertEquals(result.closed, true);
  assertEquals(result.clear, false);
});

Deno.test("shutdown flow: without a save coordinator the close still runs", async () => {
  const { calls, deps } = depsFixture({ saveNow: undefined });
  const result = await closeApplication(deps, false);
  assertEquals(kinds(calls), ["close"]);
  assertEquals(result.closed, true);
});

Deno.test("shutdown flow: a failing close reports the error without a fallback", async () => {
  const { deps } = depsFixture({
    close: () => Promise.reject(new Error("venster weg")),
  });
  const result = await closeApplication(deps, true);
  assertEquals(result.closed, false);
  assertEquals(result.usedFallback, false);
  assertEquals((result.cause as Error).message, "venster weg");
});

Deno.test("shutdown flow: a failing close asks the native fallback and retries with the confirmed wipe", async () => {
  const closes: boolean[] = [];
  const questions: string[] = [];
  const { deps } = depsFixture({
    close: (clear) => {
      closes.push(clear);
      if (closes.length === 1) return Promise.reject(new Error("mislukking"));
      return Promise.resolve();
    },
    confirmWipe: (question) => {
      questions.push(question);
      return true;
    },
  });
  const result = await closeApplication(deps, false);
  assertEquals(questions, [UI_NL_NL.shutdown.confirmQuestion]);
  assertEquals(closes, [false, true]);
  assertEquals(result, {
    closed: true,
    clear: true,
    usedFallback: true,
    cause: null,
  });
});

Deno.test("shutdown flow: declining the native fallback retries the close without wiping", async () => {
  const closes: boolean[] = [];
  const { deps } = depsFixture({
    close: (clear) => {
      closes.push(clear);
      if (closes.length === 1) return Promise.reject(new Error("mislukking"));
      return Promise.resolve();
    },
    confirmWipe: () => false,
  });
  const result = await closeApplication(deps, true);
  assertEquals(closes, [true, false]);
  assertEquals(result.closed, true);
  assertEquals(result.clear, false);
});

Deno.test("shutdown flow: a failing save also falls back to the native question", async () => {
  let confirmed = 0;
  const { calls, deps } = depsFixture({
    saveNow: () => {
      calls.push({ kind: "saveNow" });
      return Promise.reject(new Error("opslag vol"));
    },
    confirmWipe: () => {
      confirmed += 1;
      return false;
    },
  });
  const result = await closeApplication(deps, true);
  assertEquals(confirmed, 1);
  assertEquals(kinds(calls), ["saveNow", "close"]);
  assertEquals(result.usedFallback, true);
});

Deno.test("shutdown flow: a failing fallback close never claims completion", async () => {
  const { deps } = depsFixture({
    close: () => Promise.reject(new Error("blijft mislukken")),
    confirmWipe: () => true,
  });
  const result = await closeApplication(deps, true);
  assertEquals(result.closed, false);
  assertEquals(result.usedFallback, true);
  assertEquals((result.cause as Error).message, "blijft mislukken");
});

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  ) as Element | undefined;
  return must(found ?? null, `knop '${text}'`);
}

function screenHarness(hasAnswers: boolean, error: string | null = null) {
  const calls = { closes: [] as boolean[], backs: 0 };
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(ShutdownScreen as never, {
      hasAnswers,
      error,
      onClose: (clear: boolean) => {
        calls.closes.push(clear);
      },
      onBack: () => {
        calls.backs += 1;
      },
    }) as never,
  );
  return { root, calls };
}

Deno.test("shutdown screen: renders the legacy narrow page structure and copy", () => {
  const { root } = screenHarness(true);
  must(root.querySelector("div.narrow"), "narrow");
  must(root.querySelector("header.app-header"), "app-header");
  must(root.querySelector("h1.screen-title"), "screen-title");
  const subtitle = must(root.querySelector("p.screen-subtitle"), "subtitle");
  assertIncludes(subtitle.textContent, UI_NL_NL.shutdown.subtitle);
  must(root.querySelector("div.card div.card-head"), "card-head");
  const title = must(root.querySelector("h2.card-title"), "card-title");
  assertIncludes(title.textContent, UI_NL_NL.shutdown.cardTitle);
  const help = must(root.querySelector("p.card-help"), "card-help");
  assertIncludes(help.textContent, UI_NL_NL.shutdown.wipeHelp);
  must(root.querySelector("div.actions.actions--stack"), "stacked actions");
  const wipe = buttonWithText(root, UI_NL_NL.shutdown.wipeLabel);
  assertEquals(wipe.getAttribute("class"), "filled-button");
  const keep = buttonWithText(root, UI_NL_NL.shutdown.keepLabel);
  assertEquals(keep.getAttribute("class"), "text-button");
  buttonWithText(root, UI_NL_NL.shutdown.backLabel);
});

Deno.test("shutdown screen: without answers the help honestly says closing is safe", () => {
  const { root } = screenHarness(false);
  const help = must(root.querySelector("p.card-help"), "card-help");
  assertIncludes(help.textContent, UI_NL_NL.shutdown.emptyHelp);
});

Deno.test("shutdown screen: the wipe and keep buttons report their choice", async () => {
  const { root, calls } = screenHarness(true);
  await clickIn(buttonWithText(root, UI_NL_NL.shutdown.wipeLabel));
  await clickIn(buttonWithText(root, UI_NL_NL.shutdown.keepLabel));
  assertEquals(calls.closes, [true, false]);
});

Deno.test("shutdown screen: the back button returns without closing", async () => {
  const { root, calls } = screenHarness(true);
  await clickIn(buttonWithText(root, UI_NL_NL.shutdown.backLabel));
  assertEquals(calls.backs, 1);
  assertEquals(calls.closes, []);
});

Deno.test("shutdown screen: a close failure renders inline as an alert", async () => {
  const { root } = screenHarness(true, "Afsluiten mislukt: venster weg");
  await flushEffects();
  const alert = must(root.querySelector('[role="alert"]'), "alert");
  assertIncludes(alert.textContent, "Afsluiten mislukt: venster weg");
  const clean = screenHarness(true);
  assertEquals(clean.root.querySelector('[role="alert"]'), null);
});

Deno.test("shutdown screen: the screen title receives focus on mount", async () => {
  createPreactDocument();
  const { root } = screenHarness(true);
  await flushEffects();
  const title = must(root.querySelector("h1.screen-title"), "screen-title");
  assert(focusedInHarness() === title, "de schermtitel heeft de focus");
  assertEquals(title.getAttribute("tabindex"), "-1");
});

Deno.test("shutdown screen: the document title names the screen and the app", async () => {
  screenHarness(true);
  await flushEffects();
  assertEquals(document.title, `${UI_NL_NL.shutdown.title} — CV-Maker`);
});

Deno.test("shutdown screen: interactive primitives carry the WKWebView tabindex", () => {
  const { root } = screenHarness(true);
  const buttons = [...root.querySelectorAll("button")] as Element[];
  assert(buttons.length === 3, "three buttons present");
  for (const button of buttons) {
    assertEquals(button.getAttribute("tabindex"), "0");
  }
});

Deno.test("bindings shutdown port: close forwards the wipe choice to the closeApp binding", async () => {
  const inputs: { clear: boolean }[] = [];
  const port = createBindingsShutdownPort((input) => {
    inputs.push(input);
    return Promise.resolve({ ok: true as const });
  });
  assert(port);
  if (!port) throw new Error("port missing");
  await port.close(true);
  await port.close(false);
  assertEquals(inputs, [{ clear: true }, { clear: false }]);
});

Deno.test("bindings shutdown port: without the desktop binding the port is absent", () => {
  assertEquals(createBindingsShutdownPort(null), null);
});

Deno.test("native wiring: the desktop app keeps the close guard, the cvShutdown intent and the fallback", async () => {
  const source = await Deno.readTextFile(
    "src/runtime/desktop/desktop-app.ts",
  );
  assertIncludes(source, 'target.addEventListener("close"');
  assertIncludes(source, "event.preventDefault()");
  assertIncludes(source, "CV_SHUTDOWN_SCRIPT");
  assertIncludes(source, "BINDING.closeApp");
  assertIncludes(source, "confirmFallbackQuestion");
  const mainSource = await Deno.readTextFile("main.ts");
  assertIncludes(mainSource, "createDesktopApp");
  assertIncludes(mainSource, "serverPort(server)");
  const shutdownSource = await Deno.readTextFile(
    "src/ui-preact/use-shutdown.ts",
  );
  assertIncludes(shutdownSource, "CV_SHUTDOWN_GLOBAL");
  const sessionSource = await Deno.readTextFile(
    "src/ui-preact/app-session.ts",
  );
  assertIncludes(sessionSource, "createBindingsShutdownPort");
});
