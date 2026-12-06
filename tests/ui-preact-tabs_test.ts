import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import { clickIn, createPreactDocument, renderInto } from "./preact-harness.ts";
import { BROWSER_TAB_COPY } from "../src/constants/browser-tabs.ts";
import { TabConflictScreen } from "../src/ui-preact/tab-conflict-screen.tsx";

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  ) as Element | undefined;
  if (!found) throw new Error(`knop '${text}' ontbreekt`);
  return found;
}

Deno.test("tab conflict screen: the second tab gets the takeover and browse-only choice", async () => {
  let takeoverCalls = 0;
  let browseCalls = 0;
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h(TabConflictScreen as never, {
      onTakeOver: () => {
        takeoverCalls += 1;
        return Promise.resolve(false);
      },
      onBrowseOnly: () => {
        browseCalls += 1;
      },
    }) as never,
  );

  assertIncludes(root.textContent, BROWSER_TAB_COPY.conflictTitle);
  await clickIn(buttonWithText(root, BROWSER_TAB_COPY.takeoverLabel));
  assertEquals(takeoverCalls, 1);
  const alert = root.querySelector('[role="alert"]');
  assert(alert !== null, "een mislukte overname is zichtbaar");
  assertIncludes(alert?.textContent ?? "", BROWSER_TAB_COPY.takeoverFailed);
  await clickIn(buttonWithText(root, BROWSER_TAB_COPY.browseLabel));
  assertEquals(browseCalls, 1);
});
