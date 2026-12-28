import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import { createPreactDocument, renderInto } from "./preact-harness.ts";
import { AppTopbar } from "../src/ui-preact/app-topbar.tsx";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { ARTICLE_ICON_PATH } from "../src/constants/icons.ts";

const STORAGE_LABEL = UI_EN_GB.storage.statePdfOnly;

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} is missing in the test fixture`);
  return element;
}

function renderTopbar(previewOpen?: boolean): Element {
  const doc = createPreactDocument();
  const workspace = previewOpen === undefined ? undefined : {
    previewOpen,
    storageLabel: STORAGE_LABEL,
  };
  return renderInto(
    doc,
    h(AppTopbar as never, {
      stepIndex: 0,
      totalSteps: 7,
      workspace,
    }, [
      h("div", { class: "topbar-nav" }, [
        h("button", { type: "button" }, "Next"),
      ]),
    ]) as never,
  );
}

function headerOf(root: Element): Element {
  return must(root.querySelector(".app-topbar"), "topbar");
}

Deno.test("topbar workspace: an open preview composes the named grid sections", () => {
  const root = renderTopbar(true);
  const header = headerOf(root);

  assert(header.classList.contains("app-topbar--workspace"));
  assert(header.classList.contains("app-topbar--preview-open"));
  assert(root.querySelector(".app-topbar__preferences .locale-switcher"));
  assert(root.querySelector(".app-topbar__navigation .topbar-nav"));
});

Deno.test("topbar workspace: storage status sits with preferences, not in the brand", () => {
  const root = renderTopbar(true);
  const status = must(root.querySelector(".app-topbar__storage"), "storage");

  assertEquals(status.textContent, STORAGE_LABEL);
  assert(root.querySelector(".app-topbar__preferences .app-topbar__storage"));
  assertEquals(
    root.querySelector(".app-topbar__brand .app-topbar__step"),
    null,
  );
});

Deno.test("topbar workspace: the brand uses a blue document tile", () => {
  const root = renderTopbar(true);
  const tile = must(
    root.querySelector(".app-topbar__brand-tile"),
    "brand tile",
  );

  assertEquals(
    tile.querySelector("path")?.getAttribute("d"),
    ARTICLE_ICON_PATH,
  );
  assertEquals(tile.getAttribute("aria-hidden"), "true");
});

Deno.test("topbar workspace: a closed preview removes only the open modifier", () => {
  const header = headerOf(renderTopbar(false));

  assert(header.classList.contains("app-topbar--workspace"));
  assert(!header.classList.contains("app-topbar--preview-open"));
});

Deno.test("topbar outside the workspace keeps the base header", () => {
  const root = renderTopbar();

  assertEquals(headerOf(root).getAttribute("class"), "app-topbar");
  assert(root.querySelector(".app-topbar__actions .locale-switcher"));
  assertEquals(root.querySelector(".app-topbar__storage"), null);
});
