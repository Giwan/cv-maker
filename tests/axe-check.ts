import axe from "axe-core";
import type { AxeResults } from "axe-core";
import {
  Document,
  DocumentFragment,
  Element,
  HTMLCollection,
  NamedNodeMap,
  Node,
  NodeList,
} from "deno-dom";
import { assertEquals } from "./assert.ts";

const elementProto = Element.prototype as unknown as Record<string, unknown>;
const nodeProto = Node.prototype as unknown as Record<string, unknown>;

elementProto.hasAttributes ??= function (this: Element) {
  return (this.attributes as unknown as ArrayLike<unknown>).length > 0;
};
elementProto.isEqualNode ??= function (this: Element, other: Element) {
  return this === other;
};
function nodeReachesDocument(node: Node | null): boolean {
  if (!node) return false;
  return node.nodeType === 9 || nodeReachesDocument(node.parentNode);
}

nodeProto.isConnected ??= function (this: Node) {
  return nodeReachesDocument(this);
};

class FakeHTMLHtmlElement {}
class FakeHTMLBodyElement {}
class FakeHTMLElement {}

class FakeDOMRect {
  readonly x = 0;
  readonly y = 0;
  readonly width = 0;
  readonly height = 0;
  readonly top = 0;
  readonly left = 0;
  readonly right = 0;
  readonly bottom = 0;
}

elementProto.getBoundingClientRect ??= () => new FakeDOMRect();
elementProto.getClientRects ??= () => [];

function fakeComputedStyle(): unknown {
  const target: Record<string, unknown> = {
    getPropertyValue: () => "",
    length: 0,
  };
  return new Proxy(target, {
    get(inner, prop) {
      return prop in inner ? inner[prop as string] : "";
    },
  });
}

function fakeWindow(doc: unknown): Record<string, unknown> {
  const win: Record<string, unknown> = {
    Node,
    NodeList,
    Element,
    Document,
    DocumentFragment,
    HTMLCollection,
    NamedNodeMap,
    HTMLHtmlElement: FakeHTMLHtmlElement,
    HTMLBodyElement: FakeHTMLBodyElement,
    HTMLElement: FakeHTMLElement,
    DOMRect: FakeDOMRect,
    NodeFilter: { SHOW_ALL: 0xffffffff, SHOW_ELEMENT: 0x1 },
    getComputedStyle: fakeComputedStyle,
    addEventListener: () => {},
    removeEventListener: () => {},
    innerWidth: 1024,
    innerHeight: 768,
    origin: "http://localhost",
    location: {
      href: "http://localhost/",
      origin: "http://localhost",
      protocol: "http:",
    },
    performance: globalThis.performance,
    URL,
    Uint32Array,
    Intl,
  };
  win.self = win;
  win.top = win;
  win.parent = win;
  win.document = doc;
  return win;
}

function installAxeWindow(doc: Document): void {
  const record = doc as unknown as Record<string, unknown>;
  record.defaultView ??= fakeWindow(doc);
  record.styleSheets ??= [];
}

const AXE_DISABLED_RULES = {
  "color-contrast": { enabled: false },
  "target-size": { enabled: false },
} as const;

export async function axeViolations(root: Element): Promise<AxeResults> {
  const doc = root.ownerDocument;
  if (doc) installAxeWindow(doc);
  return await axe.run(root as never, { rules: AXE_DISABLED_RULES });
}

function violationLines(results: AxeResults): string[] {
  return results.violations.map((violation) => {
    const targets = violation.nodes.map((node) => JSON.stringify(node.target))
      .join(", ");
    return `${violation.id} (${violation.impact}): ${targets}`;
  });
}

export async function assertNoAxeViolations(
  root: Element,
  screen: string,
): Promise<void> {
  const results = await axeViolations(root);
  assertEquals(
    violationLines(results).join("\n"),
    "",
    `${screen} heeft axe-schendingen\nincomplete: ${
      results.incomplete.map((rule) => rule.id).join(", ")
    }`,
  );
}
