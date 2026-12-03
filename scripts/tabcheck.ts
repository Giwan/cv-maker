import { DOMParser, Element, Node } from "deno-dom";
import { hasContent } from "../src/guards.ts";

const ROOT = new URL("../", import.meta.url).pathname;
const BASE = "http://127.0.0.1:8765";
const BOOT_TIMEOUT_MS = 20000;
const STEP_WAIT_MS = 5000;

const TAB_ON = "0";
const TRANSPORT_SCRIPT = "transport.js";
const WEBKIT_SKIPPED =
  "main button, main summary, main a[href], main input[type=checkbox], main input[type=radio]";
const SEQUENTIAL =
  "main button, main summary, main a[href], main select, main textarea, main input:not([type=hidden])";

const failures: string[] = [];
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(name);
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (probe: () => unknown): Promise<boolean> => {
  const deadline = Date.now() + STEP_WAIT_MS;
  while (Date.now() < deadline) {
    if (probe()) return true;
    await sleep(50);
  }
  return false;
};

function describe(el: Element): string {
  const label = (el.textContent ?? "").trim().slice(0, 30) ||
    el.getAttribute("aria-label") || el.getAttribute("name") || el.id;
  return `${el.tagName.toLowerCase()} "${label}"`;
}

function patchDom() {
  (Element.prototype as unknown as Record<string, unknown>).focus =
    function () {};
  (Element.prototype as unknown as Record<string, unknown>).replaceChildren =
    function (this: Element, ...nodes: Node[]) {
      while (this.firstChild) this.removeChild(this.firstChild);
      this.append(...nodes);
    };
  Object.defineProperty(Element.prototype, "style", {
    get(this: Element & { _style?: object }) {
      return (this._style ??= {});
    },
  });
}

function startServer(): Deno.ChildProcess {
  return new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-read",
      "--allow-write",
      "--allow-env",
      "--allow-net",
      "main.ts",
    ],
    cwd: ROOT,
    env: {
      DENO_SERVE_ADDRESS: "tcp:127.0.0.1:8765",
      CV_MAKER_DATA_DIR: "/tmp/cv-tabcheck-data",
      CV_MAKER_EXPORT_DIR: "/tmp/cv-tabcheck-export",
    },
    stdout: "inherit",
    stderr: "inherit",
  }).spawn();
}

async function waitForServer(): Promise<void> {
  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const ok = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(2000) })
      .then((r) => r.ok)
      .catch(() => false);
    if (ok) return;
    await sleep(100);
  }
  throw new Error(`server antwoordt niet op ${BASE}`);
}

async function makePage(base: string, path: string, scripts: string[]) {
  const doc = new DOMParser().parseFromString(
    await (await fetch(`${base}${path}`)).text(),
    "text/html",
  );
  (doc as unknown as Record<string, unknown>).createElementNS = (
    _ns: string,
    tag: string,
  ) => doc.createElement(tag);

  const sandbox: Record<string, unknown> = {
    addEventListener: () => {},
    scrollTo: () => {},
  };
  const run = (code: string) =>
    new Function("document", "globalThis", "Node", code)(doc, sandbox, Node);
  for (const name of scripts) {
    run(await (await fetch(`${base}/${name}`)).text());
    if (name === TRANSPORT_SCRIPT) {
      (sandbox.cv as Record<string, unknown>).call = async (
        callName: string,
        ...args: unknown[]
      ) => {
        const response = await fetch(`${base}/api`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: callName, args }),
        });
        const payload = await response.json();
        if (!payload.ok) throw new Error(payload.error ?? "api fout");
        return payload.result;
      };
    }
  }
  return doc;
}

function tabStopsOf(doc: { querySelectorAll: (sel: string) => unknown }) {
  const elements = (
    sel: string,
  ) => [...(doc.querySelectorAll(sel) as Iterable<Element>)];
  const skipped = elements(WEBKIT_SKIPPED);
  const order = elements(SEQUENTIAL).map(describe).join(" | ");
  return { skipped, order };
}

function checkTabStops(
  scope: string,
  doc: { querySelectorAll: (sel: string) => unknown },
) {
  const { skipped, order } = tabStopsOf(doc);
  check(
    `${scope}: webkit-overgeslagen elementen hebben tabindex=0`,
    hasContent(skipped) &&
      skipped.every((el) => el.getAttribute("tabindex") === TAB_ON),
    skipped.filter((el) => el.getAttribute("tabindex") !== TAB_ON)
      .map(describe).join(", ") || `${skipped.length} elementen`,
  );

  const vorige = order.indexOf('"Vorige"');
  const vooruit = order.search(/"Volgende"|"Naar de preview"/);
  if (vorige === -1) {
    console.log(`  ${scope}: geen wizard-nav — ${order.slice(-120)}`);
  } else {
    check(
      `${scope}: Vorige staat voor de doorgaande actie`,
      vooruit === -1 || vooruit > vorige,
      order.slice(-120),
    );
  }
}

async function checkBeheer(base: string) {
  const doc = await makePage(base, "/beheer.html", [
    "constants.js",
    "question-type.js",
    "predicates.js",
    "dom.js",
    "transport.js",
    "helpers.js",
    "editor.js",
    "beheer.js",
  ]);
  const rendered = await waitFor(() =>
    doc.querySelector("main summary, main button")
  );
  check("beheer: editor gerenderd", rendered);
  checkTabStops("beheer", doc);
}

patchDom();
const server = startServer();
try {
  await waitForServer();
  await checkBeheer(BASE);
} finally {
  server.kill("SIGTERM");
}

console.log(
  failures.length ? `\n${failures.length} FAIL` : "\nALLE CHECKS GESLAAGD",
);
Deno.exit(failures.length ? 1 : 0);
