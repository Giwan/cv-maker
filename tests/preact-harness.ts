import { type Document, DOMParser, Element } from "deno-dom";
import type { ComponentChildren } from "preact";
import { h, options, render } from "preact";
import { DOM_EVENT } from "../src/constants/dom-events.ts";
import { isEmpty, isPresent } from "../src/guards.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { stringsFor } from "../src/locales.ts";
import { UiLocaleContext } from "../src/ui-preact/locale-context.ts";
import type { Locale } from "../src/types/locale.ts";
import type { UiLocale } from "../src/types/ui/locale.ts";
import type { PdfExportRun } from "../src/types/ui/export.ts";

type FrameCallback = (time: number) => void;

const pendingEffectFlushes: FrameCallback[] = [];

function scheduleEffectFlush(callback: FrameCallback): number {
  pendingEffectFlushes.push(callback);
  return pendingEffectFlushes.length;
}

function installDeterministicEffectScheduling(): void {
  (options as unknown as Record<string, unknown>).requestAnimationFrame =
    scheduleEffectFlush;
}

installDeterministicEffectScheduling();

const LOWERCASE_HANDLER_PROPS = [
  "oninput",
  "onchange",
  "onclick",
  "onkeydown",
  "onkeyup",
  "onblur",
  "onfocus",
  "oncancel",
  "onsubmit",
  "onpointerdown",
];

const VALUE_TAGS = new Set(["input", "textarea", "select"]);

const proto = Element.prototype as unknown as Record<string, unknown>;

for (const name of LOWERCASE_HANDLER_PROPS) {
  if (!(name in proto)) proto[name] = null;
}

if (!Object.prototype.hasOwnProperty.call(proto, "style")) {
  Object.defineProperty(Element.prototype, "style", {
    get(this: Element) {
      const self = this as unknown as Record<string, unknown>;
      if (!self.__style) {
        const style = {} as Record<string, unknown>;
        style.setProperty = (key: string, value: string) => {
          style[key] = value;
        };
        style.removeProperty = (key: string) => {
          delete style[key];
        };
        self.__style = style;
      }
      return self.__style;
    },
    configurable: true,
  });
}

proto.focus ??= function (this: Element) {
  lastFocused = this;
};

let lastFocused: Element | null = null;
let activeHarnessRoot: Element | null = null;

export function focusedInHarness(): Element | null {
  return lastFocused;
}

export function focusIn(element: Element | null): void {
  if (!element) throw new Error("focuselement ontbreekt in de testfixture");
  (element as unknown as { focus: () => void }).focus();
}

function patchCreateElement(doc: Document): void {
  const original = doc.createElement.bind(doc);
  (doc as unknown as Record<string, unknown>).createElement = (
    tag: string,
  ) => {
    const element = original(tag);
    const record = element as unknown as Record<string, unknown>;
    if (VALUE_TAGS.has(tag)) {
      record.value = "";
      if (tag === "input") {
        record.checked = false;
        record.disabled = false;
      }
      if (tag === "select") record.disabled = false;
    }
    if (tag === "button") record.disabled = false;
    if (tag === "dialog") {
      record.showModal = () => element.setAttribute("open", "");
      record.close = () => element.removeAttribute("open");
    }
    return element;
  };
  (doc as unknown as Record<string, unknown>).createElementNS = (
    _namespace: string,
    tag: string,
  ) =>
    (doc as unknown as { createElement: (name: string) => Element })
      .createElement(tag);
}

export function createPreactDocument(): Document {
  const doc = new DOMParser().parseFromString(
    '<!doctype html><html><body><div id="root"></div></body></html>',
    "text/html",
  );
  patchCreateElement(doc);
  if (isPresent(activeHarnessRoot)) {
    render(null, activeHarnessRoot as unknown as HTMLElement);
  }
  lastFocused = null;
  Object.defineProperty(doc, "activeElement", {
    get: () => lastFocused,
    configurable: true,
  });
  activeHarnessRoot = rootOf(doc);
  (globalThis as Record<string, unknown>).document = doc;
  return doc;
}

export function rootOf(doc: Document): Element {
  const root = doc.getElementById("root");
  if (!root) throw new Error("de test-root ontbreekt");
  return root;
}

const TEST_UI_LOCALES: Partial<Record<Locale, UiLocale>> = {};

function testUiLocale(locale: Locale): UiLocale {
  const cached = TEST_UI_LOCALES[locale];
  if (cached) return cached;
  const created: UiLocale = {
    locale,
    strings: stringsFor(locale),
    setLocale: () => {},
  };
  TEST_UI_LOCALES[locale] = created;
  return created;
}

function withTestLocale(
  tree: ComponentChildren,
  locale: Locale,
): ComponentChildren {
  return h(
    UiLocaleContext.Provider,
    { value: testUiLocale(locale) },
    tree,
  );
}

export function renderInto(
  doc: Document,
  tree: ComponentChildren,
  locale: Locale = DUTCH_LOCALE,
): Element {
  const root = rootOf(doc);
  render(
    withTestLocale(tree, locale) as never,
    root as unknown as HTMLElement,
  );
  return root;
}

export async function flushPreact(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

const MAX_SETTLE_ROUNDS = 100;

function drainEffectFlushes(callbacks: FrameCallback[]): void {
  for (const callback of callbacks) callback(0);
}

export async function flushEffects(): Promise<void> {
  for (let round = 0; round < MAX_SETTLE_ROUNDS; round++) {
    await flushPreact();
    const callbacks = pendingEffectFlushes.splice(0);
    if (isEmpty(callbacks)) return;
    drainEffectFlushes(callbacks);
  }
}

export function inputValue(element: Element): string {
  return (element as unknown as { value: string }).value;
}

export async function typeIn(
  element: Element | null,
  value: string,
): Promise<void> {
  if (!element) throw new Error("invoerelement ontbreekt in de testfixture");
  (element as unknown as { value: string }).value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
  await flushEffects();
}

export async function blurIn(element: Element | null): Promise<void> {
  if (!element) throw new Error("invoerelement ontbreekt in de testfixture");
  element.dispatchEvent(new Event("blur", { bubbles: true }));
  await flushEffects();
}

const noopKeydownListener = (): void => undefined;

export async function keydownIn(
  element: Element | null,
  event: Event,
): Promise<void> {
  if (!element) throw new Error("toetsenelement ontbreekt in de testfixture");
  element.addEventListener(DOM_EVENT.keydown, noopKeydownListener);
  element.dispatchEvent(event);
  await flushEffects();
}

export function firstField(root: Element): Element | null {
  const scope = root.querySelector("main") ?? root;
  const fields = [...scope.querySelectorAll("input, select, textarea")];
  return fields.find((field) => field.getAttribute("type") !== "file") ?? null;
}

export function checkedOf(element: Element): boolean {
  return (element as unknown as { checked: boolean }).checked;
}

export function disabledOf(element: Element): boolean {
  return (element as unknown as { disabled: boolean }).disabled;
}

export async function clickIn(element: Element | null): Promise<void> {
  if (!element) throw new Error("klikelement ontbreekt in de testfixture");
  element.dispatchEvent(new Event("click", { bubbles: true }));
  await flushEffects();
}

export async function changeIn(element: Element | null): Promise<void> {
  if (!element) throw new Error("invoerelement ontbreekt in de testfixture");
  element.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
}

export async function checkIn(
  element: Element | null,
  checked: boolean,
): Promise<void> {
  if (!element) throw new Error("keuzevak ontbreekt in de testfixture");
  (element as unknown as { checked: boolean }).checked = checked;
  element.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
}

export async function selectIn(
  element: Element | null,
  value: string,
): Promise<void> {
  if (!element) throw new Error("keuzelijst ontbreekt in de testfixture");
  (element as unknown as { value: string }).value = value;
  element.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
}

export async function submitIn(element: Element | null): Promise<void> {
  if (!element) throw new Error("formulier ontbreekt in de testfixture");
  const event = new Event("submit", { bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  await flushEffects();
}

export function stubPdfExportRun(): PdfExportRun {
  return {
    status: null,
    error: null,
    succeeded: false,
    busy: false,
    startExport: () => Promise.resolve(null),
  };
}
