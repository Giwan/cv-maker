import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  focusedInHarness,
  renderInto,
} from "./preact-harness.ts";
import { APP_NAME } from "../src/constants/app.ts";
import { DONE_COPY } from "../src/constants/finish.ts";
import { DoneScreen } from "../src/ui-preact/done-screen.tsx";

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function doneHarness(overrides: Record<string, unknown> = {}) {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(DoneScreen as never, {
      onNew: () => {},
      onOpenPdf: () => Promise.resolve(),
      ...overrides,
    }) as never,
  );
  return { doc, root };
}

Deno.test("done screen: the document title names the finished state and the app", async () => {
  doneHarness();
  await flushEffects();
  assertEquals(document.title, `${DONE_COPY.title} — ${APP_NAME}`);
});

Deno.test("done screen: the screen title receives focus on mount", async () => {
  const { root } = doneHarness();
  await flushEffects();
  const title = must(root.querySelector("h1.screen-title"), "screen-title");
  assert(focusedInHarness() === title);
  assertEquals(title.getAttribute("tabindex"), "-1");
});

Deno.test("done screen: the copy confirms the wipe and offers both ways on", async () => {
  const { root } = doneHarness();
  await flushEffects();
  assertEquals(
    root.querySelector("h1.screen-title")?.textContent,
    DONE_COPY.title,
  );
  assert(root.textContent.includes(DONE_COPY.subtitle));
  assert(root.textContent.includes(DONE_COPY.newLabel));
  assert(root.textContent.includes(DONE_COPY.openLabel));
});

Deno.test("done screen: the new-cv action forwards the choice", async () => {
  let news = 0;
  const { root } = doneHarness({
    onNew: () => {
      news += 1;
    },
  });
  await flushEffects();
  const buttons = [...root.querySelectorAll("button")] as Element[];
  const newButton = buttons.find((button) =>
    button.textContent === DONE_COPY.newLabel
  );
  await clickIn(must(newButton ?? null, "nieuwe-cv-knop"));
  assertEquals(news, 1);
});
