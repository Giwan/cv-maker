import { type Document, DOMParser, Element } from "deno-dom";
import { APP_SCRIPT } from "../src/constants/app.ts";
import { browserConstants } from "../src/ui-constants.ts";
import { readFieldScripts } from "../src/ui.ts";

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

export async function loadFields(
  globals: Record<string, unknown>,
  doc: Document,
): Promise<void> {
  await runScript(globals, doc, await readFieldScripts());
}

export const APP_SCREENS = [
  "app/done.js",
  "app/preview.js",
  "app/shutdown.js",
  "app/start.js",
  "app/wizard.js",
];

export async function loadApp(
  globals: Record<string, unknown>,
  doc: Document,
): Promise<void> {
  const saveCoordinator = await Deno.readTextFile(
    uiUrl(`app/${APP_SCRIPT.saveCoordinator}`),
  );
  const core = await Deno.readTextFile(uiUrl(`app/${APP_SCRIPT.core}`));
  await runScript(globals, doc, [saveCoordinator, core].join("\n"));
  for (const name of APP_SCREENS) await loadUiScript(globals, doc, name);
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

export interface FieldProbe {
  sets: unknown[];
  saves: number;
  renders: number;
  renderInput: (
    question: Record<string, unknown>,
    value: unknown,
    scope?: string,
  ) => Element;
  cardShell: (
    question: Record<string, unknown>,
    body: Element,
    options?: Record<string, unknown>,
  ) => Element;
}

export function createFieldProbe(
  globals: Record<string, unknown>,
  extraDeps: Record<string, unknown> = {},
): FieldProbe {
  const cvFields = globals.cvFields as {
    createFields: (deps: Record<string, unknown>) => {
      renderInput: (
        question: Record<string, unknown>,
        value: unknown,
        set: (next: unknown) => void,
        scope?: string,
      ) => Element;
      cardShell: FieldProbe["cardShell"];
    };
  };
  const dom = globals.cvDom as Record<string, unknown>;
  const helpers = globals.cvHelpers as Record<string, unknown>;
  const probe: FieldProbe = {
    sets: [],
    saves: 0,
    renders: 0,
    renderInput: () => {
      throw new Error("niet geinitialiseerd");
    },
    cardShell: () => {
      throw new Error("niet geinitialiseerd");
    },
  };
  const created = cvFields.createFields({
    ICONS: dom.ICONS,
    svg: dom.svg,
    h: dom.h,
    toast: dom.toast,
    button: dom.button,
    iconButton: dom.iconButton,
    api: () => Promise.resolve(null),
    hasContent: helpers.hasContent,
    isEmpty: helpers.isEmpty,
    isPresent: helpers.isPresent,
    isPhotoObject: helpers.isPhotoObject,
    allowsCustom: helpers.allowsCustom,
    slug: helpers.slug,
    toDateInputValue: helpers.toDateInputValue,
    focusTitle: dom.focusTitle,
    isFilled: (_question: unknown, value: unknown) =>
      (helpers.hasContent as (v: unknown) => boolean)(value),
    answerFor: () => undefined,
    scheduleSave: () => {
      probe.saves += 1;
    },
    render: () => {
      probe.renders += 1;
    },
    getPhotoUrl: () => null,
    setPhotoUrl: () => {},
    revokePhoto: () => {},
    photoUrlFor: () => Promise.resolve(null),
    ...extraDeps,
  });
  probe.renderInput = (question, value, scope = "") =>
    created.renderInput(
      question,
      value,
      (next: unknown) => probe.sets.push(next),
      scope,
    );
  probe.cardShell = created.cardShell;
  return probe;
}

export const firstInput = (root: Element) =>
  root.querySelector("input, select, textarea");

export interface FakeClock {
  advance: (ms: number) => void;
  restore: () => void;
  pending: () => number;
}

export function installFakeClock(): FakeClock {
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  let now = 0;
  let nextId = 1;
  const timers = new Map<number, { cb: () => void; at: number }>();
  globalThis.setTimeout = ((cb: () => void, ms = 0) => {
    const id = nextId++;
    timers.set(id, { cb, at: now + ms });
    return id;
  }) as unknown as typeof setTimeout;
  globalThis.clearTimeout = ((id: number) => {
    timers.delete(id);
  }) as unknown as typeof clearTimeout;
  const advance = (ms: number) => {
    const end = now + ms;
    for (;;) {
      const due = [...timers.entries()]
        .filter(([, timer]) => timer.at <= end)
        .sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!due) break;
      timers.delete(due[0]);
      now = Math.max(now, due[1].at);
      due[1].cb();
    }
    now = end;
  };
  return {
    advance,
    pending: () => timers.size,
    restore: () => {
      globalThis.setTimeout = realSetTimeout;
      globalThis.clearTimeout = realClearTimeout;
    },
  };
}

export interface AppProbe {
  ctx: Record<string, unknown>;
  render: () => void;
  api: ApiStub;
  globals: Record<string, unknown>;
  doc: Document;
}

export async function createAppProbe(
  handlers: Record<string, (payload: unknown) => unknown> = {},
): Promise<AppProbe> {
  const api = createApiStub(handlers);
  const globals = createGlobals(api);
  const doc = createDocument();
  await loadBaseUi(globals, doc);
  await loadFields(globals, doc);
  await loadApp(globals, doc);
  const app = globals.cvApp as {
    ctx: Record<string, unknown>;
    render: () => void;
  };
  return { ctx: app.ctx, render: app.render, api, globals, doc };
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

export function stepsFixture() {
  return {
    id: "test",
    version: 1,
    title: "Testvragen",
    steps: [
      {
        id: "stap-1",
        title: "Basis",
        intro: "Over jezelf",
        questions: [
          {
            qid: "basics.name",
            type: "text",
            label: "Naam",
            required: true,
          },
        ],
      },
      {
        id: "stap-2",
        title: "Ervaring",
        questions: [
          {
            qid: "werk",
            type: "group",
            label: "Werkervaring",
            questions: [{ qid: "functie", type: "text", label: "Functie" }],
          },
        ],
      },
      { id: "stap-3", title: "Afronden", questions: [] },
    ],
  };
}

export function startWizard(probe: AppProbe, concept = conceptFixture()) {
  const state = probe.ctx.state as Record<string, unknown>;
  const screens = probe.ctx.SCREEN as Record<string, string>;
  state.questions = stepsFixture();
  state.concept = concept;
  state.screen = screens.wizard;
  state.stepIndex = 0;
  probe.render();
}

export function makeQuestion(
  type: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return { qid: "test.vraag", type, label: "Testvraag", ...extra };
}
