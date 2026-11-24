import { DOMParser, Element } from "deno-dom";
import { assert, assertEquals } from "./assert.ts";
import { DIALOG_KEY } from "../src/constants/ui.ts";
import { browserConstants } from "../src/ui-constants.ts";

const doc = new DOMParser().parseFromString(
  "<!doctype html><html><body></body></html>",
  "text/html",
);
(doc as unknown as Record<string, unknown>).createElementNS = (
  _ns: string,
  tag: string,
) => doc.createElement(tag);

let activeElement: Element | null = null;
Object.defineProperty(doc, "activeElement", {
  get: () => activeElement,
  configurable: true,
});
(Element.prototype as unknown as Record<string, unknown>).focus = function (
  this: Element,
) {
  activeElement = this;
};

const globals: Record<string, unknown> = {
  cvConstants: browserConstants(),
};
const runScript = async (name: string) =>
  new Function(
    "globalThis",
    "document",
    "Node",
    await Deno.readTextFile(new URL(`../src/ui/${name}`, import.meta.url)),
  )(globals, doc, Object);
await runScript("predicates.js");
await runScript("dom.js");

const { confirmDialog } = globals.cvDom as {
  confirmDialog: (content: {
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
  }) => Promise<boolean>;
};

const content = {
  title: "Gegevens wissen?",
  message: "Alleen de PDF blijft over.",
  confirmText: "Ja, afronden",
  cancelText: "Annuleren",
};

const dialogButtons = () =>
  [...doc.querySelectorAll(".dialog button")] as Element[];

const keydown = (key: string, shiftKey = false) => {
  const event = new Event("keydown") as Event & {
    key: string;
    shiftKey: boolean;
  };
  event.key = key;
  event.shiftKey = shiftKey;
  return event;
};

const pressInDialog = (key: string, shiftKey = false) =>
  doc.querySelector(".dialog")?.dispatchEvent(keydown(key, shiftKey));

Deno.test("confirmDialog toont een modal met titel, tekst en twee knoppen", async () => {
  const choice = confirmDialog(content);
  const panel = doc.querySelector(".dialog");
  assert(panel);
  assertEquals(panel?.getAttribute("role"), "dialog");
  assertEquals(panel?.getAttribute("aria-modal"), "true");
  assertEquals(panel?.getAttribute("aria-labelledby"), "dialog-title");
  assertEquals(
    doc.querySelector("#dialog-message")?.textContent,
    content.message,
  );
  const buttons = dialogButtons();
  assertEquals(buttons.length, 2);
  assertEquals(
    buttons.map((button) => button.textContent),
    [content.cancelText, content.confirmText],
  );
  assert(buttons.every((button) => button.getAttribute("tabindex") === "0"));
  assert(activeElement === buttons[0]);
  buttons[1].dispatchEvent(new Event("click"));
  assertEquals(await choice, true);
  assertEquals(doc.querySelector(".dialog-backdrop"), null);
});

Deno.test("confirmDialog geeft false bij Annuleren", async () => {
  const choice = confirmDialog(content);
  const buttons = dialogButtons();
  assertEquals(buttons.length, 2);
  buttons[0].dispatchEvent(new Event("click"));
  assertEquals(await choice, false);
  assertEquals(doc.querySelector(".dialog-backdrop"), null);
});

Deno.test("Escape sluit de dialoog zonder keuze", async () => {
  const choice = confirmDialog(content);
  pressInDialog(DIALOG_KEY.escape);
  assertEquals(await choice, false);
  assertEquals(doc.querySelector(".dialog-backdrop"), null);
});

Deno.test("Tab houdt de focus tussen de twee knoppen", async () => {
  const choice = confirmDialog(content);
  const [cancel, confirm] = dialogButtons();
  activeElement = cancel;
  pressInDialog(DIALOG_KEY.tab, true);
  assert(activeElement === confirm);
  pressInDialog(DIALOG_KEY.tab);
  assert(activeElement === cancel);
  cancel.dispatchEvent(new Event("click"));
  await choice;
});

Deno.test("de focus gaat na sluiten terug naar de vorige knop", async () => {
  const opener = doc.createElement("button");
  doc.body.append(opener);
  activeElement = opener;
  const choice = confirmDialog(content);
  dialogButtons()[1].dispatchEvent(new Event("click"));
  assertEquals(await choice, true);
  assert(activeElement === opener);
  opener.parentNode?.removeChild(opener);
});

const previewGlobals: Record<string, unknown> = { cvAppScreens: {} };
new Function(
  "globalThis",
  await Deno.readTextFile(
    new URL("../src/ui/app/preview.js", import.meta.url),
  ),
)(previewGlobals);
const { finishWithConfirmation } = previewGlobals.cvAppScreens as {
  finishWithConfirmation: (ctx: Record<string, unknown>) => Promise<void>;
};

const finishContext = (confirmed: boolean, calls: string[]) => ({
  confirmDialog: () => Promise.resolve(confirmed),
  saveNow: () => Promise.resolve(),
  api: (name: string) => {
    calls.push(name);
    return Promise.resolve({ path: "cv.pdf" });
  },
  revokePhoto: () => {},
  state: { concept: {}, screen: "wizard" },
  SCREEN: { done: "done" },
  render: () => {},
  toast: () => {},
  TOAST_KIND: { ok: "ok", error: "error" },
});

Deno.test("Annuleren laat het concept intact", async () => {
  const calls: string[] = [];
  const ctx = finishContext(false, calls);
  await finishWithConfirmation(ctx);
  assertEquals(calls, []);
  assertEquals(ctx.state.screen, "wizard");
});

Deno.test("Ja, afronden schrijft de PDF en wist het concept", async () => {
  const calls: string[] = [];
  const ctx = finishContext(true, calls);
  await finishWithConfirmation(ctx);
  assertEquals(calls, ["finishSession"]);
  assertEquals(ctx.state.screen, "done");
});
