import { type Document, DOMParser, Element } from "deno-dom";
import { browserConstants } from "../src/ui-constants.ts";

export type FakeElement = Element & Record<string, unknown>;

const proto = Element.prototype as unknown as Record<string, unknown>;

let activeElement: Element | null = null;

export const activeInHarness = () => activeElement;

export function resetActiveElement(): void {
  activeElement = null;
}

proto.focus ??= function (this: Element) {
  activeElement = this;
};

proto.click ??= function (this: Element) {
  this.dispatchEvent(new Event("click", { bubbles: true }));
};

if (!Object.prototype.hasOwnProperty.call(proto, "style")) {
  Object.defineProperty(Element.prototype, "style", {
    get(this: Element) {
      const self = this as unknown as Record<string, unknown>;
      self.__style ??= {};
      return self.__style;
    },
    configurable: true,
  });
}

proto.replaceChildren ??= function (this: Element, ...nodes: unknown[]) {
  while (this.firstChild) this.removeChild(this.firstChild);
  for (const node of nodes) {
    this.appendChild(node as never);
  }
};

export function createDocument(): Document {
  const doc = new DOMParser().parseFromString(
    '<!doctype html><html><body><main id="app"></main><div id="toast" class="toast"></div></body></html>',
    "text/html",
  );
  const originalCreate = doc.createElement.bind(doc);
  const create = (tag: string) => {
    const element = originalCreate(tag);
    if (tag === "input" || tag === "textarea" || tag === "select") {
      (element as unknown as Record<string, unknown>).value = "";
    }
    return element;
  };
  (doc as unknown as Record<string, unknown>).createElement = create;
  (doc as unknown as Record<string, unknown>).createElementNS = (
    _ns: string,
    tag: string,
  ) => create(tag);
  Object.defineProperty(doc, "activeElement", {
    get: () => activeElement,
    configurable: true,
  });
  return doc as unknown as Document;
}

export type ScriptRunner = (name: string) => Promise<void>;

const uiUrl = (name: string) => new URL(`../src/ui/${name}`, import.meta.url);

export async function runScript(
  globals: Record<string, unknown>,
  doc: Document,
  source: string,
): Promise<void> {
  await new Function(
    "globalThis",
    "document",
    "Node",
    source,
  )(globals, doc, Object);
}

export async function loadUiScript(
  globals: Record<string, unknown>,
  doc: Document,
  name: string,
): Promise<void> {
  await runScript(globals, doc, await Deno.readTextFile(uiUrl(name)));
}

export async function loadBaseUi(
  globals: Record<string, unknown>,
  doc: Document,
): Promise<void> {
  await loadUiScript(globals, doc, "question-type.js");
  await loadUiScript(globals, doc, "predicates.js");
  await loadUiScript(globals, doc, "dom.js");
  await loadUiScript(globals, doc, "helpers.js");
}

export interface ApiCall {
  name: string;
  payload: unknown;
}

export interface ApiStub {
  calls: ApiCall[];
  call: (name: string, payload?: unknown) => Promise<unknown>;
  handlers: Record<string, (payload: unknown) => unknown>;
}

export function createApiStub(
  handlers: Record<string, (payload: unknown) => unknown> = {},
): ApiStub {
  const calls: ApiCall[] = [];
  return {
    calls,
    handlers,
    call: (name: string, payload?: unknown) => {
      calls.push({ name, payload });
      const handler = handlers[name];
      if (!handler) return Promise.resolve(null);
      return Promise.resolve().then(() => handler(payload));
    },
  };
}

export function createGlobals(api: ApiStub): Record<string, unknown> {
  return {
    cvConstants: browserConstants(),
    cv: { call: api.call },
    scrollTo: () => {},
    addEventListener: () => {},
  };
}

export const asInput = (element: Element | null) =>
  element as unknown as {
    value: string;
    checked: boolean;
    disabled: boolean;
    files: unknown[];
    hidden: boolean;
  };

export function must<T>(value: T, what = "element"): NonNullable<T> {
  if (value === null || value === undefined) {
    throw new Error(`${what} ontbreekt in de testfixture`);
  }
  return value as NonNullable<T>;
}

function present(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

export const typeValue = (input: Element | null, value: string): void => {
  const target = present(input, "invoerveld");
  asInput(target).value = value;
  target.dispatchEvent(new Event("input", { bubbles: true }));
};

export const changeValue = (input: Element | null, value: string): void => {
  const target = present(input, "invoerveld");
  asInput(target).value = value;
  target.dispatchEvent(new Event("change", { bubbles: true }));
};

export const clickElement = (element: Element | null): void => {
  present(element, "knop").dispatchEvent(new Event("click", { bubbles: true }));
};

export const checkElement = (
  element: Element | null,
  checked: boolean,
): void => {
  const target = present(element, "keuzevak");
  asInput(target).checked = checked;
  target.dispatchEvent(new Event("change", { bubbles: true }));
};

export async function flushMicrotasks(rounds = 30): Promise<void> {
  for (let index = 0; index < rounds; index++) await null;
}

export function conceptFixture(extra: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    questions: { id: "test", version: 1 },
    answers: {},
    ui: { lastStepId: "stap-1" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
    ...extra,
  };
}

export function makeQuestion(
  type: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return { qid: "test.vraag", type, label: "Testvraag", ...extra };
}
