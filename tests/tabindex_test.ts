import { DOMParser } from "deno-dom";
import { assert, assertEquals } from "./assert.ts";
import { browserConstants } from "../src/ui-constants.ts";

const TAB_ON = "0";
const TAB_OFF = "-1";

const doc = new DOMParser().parseFromString(
  "<!doctype html><html><body></body></html>",
  "text/html",
);
(doc as unknown as Record<string, unknown>).createElementNS = (
  _ns: string,
  tag: string,
) => doc.createElement(tag);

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

const cvDom = globals.cvDom as {
  h: (tag: string, props?: Record<string, unknown>, ...children: unknown[]) => {
    getAttribute: (name: string) => string | null;
  };
  button: (
    props?: Record<string, unknown>,
    ...children: unknown[]
  ) => { getAttribute: (name: string) => string | null };
  iconButton: (
    props: Record<string, unknown>,
    icon: string,
    label: string,
  ) => { getAttribute: (name: string) => string | null };
  ICONS: Record<string, string>;
};

const tabindexOf = (tag: string, props?: Record<string, unknown>) =>
  cvDom.h(tag, props).getAttribute("tabindex");

Deno.test("h() geeft webkit-overgeslagen elementen tabindex=0", () => {
  assertEquals(tabindexOf("button"), TAB_ON);
  assertEquals(tabindexOf("summary"), TAB_ON);
  assertEquals(tabindexOf("a", { href: "/beheer" }), TAB_ON);
  assertEquals(tabindexOf("input", { type: "checkbox" }), TAB_ON);
  assertEquals(tabindexOf("input", { type: "radio" }), TAB_ON);
});

Deno.test("h() laat tekstvelden en passieve elementen ongemoeid", () => {
  assertEquals(tabindexOf("textarea"), null);
  assertEquals(tabindexOf("select"), null);
  assertEquals(tabindexOf("input", { type: "text" }), null);
  assertEquals(tabindexOf("input", { type: "date" }), null);
  assertEquals(tabindexOf("input", { type: "hidden" }), null);
  assertEquals(tabindexOf("input", { type: "file" }), null);
  assertEquals(tabindexOf("a"), null);
  assertEquals(tabindexOf("div"), null);
  assertEquals(tabindexOf("h1"), null);
});

Deno.test("h() respecteert een expliciete tabindex", () => {
  assertEquals(tabindexOf("button", { tabindex: TAB_OFF }), TAB_OFF);
  assertEquals(
    tabindexOf("input", { type: "checkbox", tabindex: "5" }),
    "5",
  );
  assertEquals(tabindexOf("summary", { tabindex: TAB_OFF }), TAB_OFF);
});

Deno.test("button- en iconButton-fabrieken erven tabindex=0", () => {
  assertEquals(cvDom.button({}).getAttribute("tabindex"), TAB_ON);
  assert(
    cvDom.iconButton({}, cvDom.ICONS.add, "toevoegen").getAttribute(
      "tabindex",
    ) === TAB_ON,
  );
});
