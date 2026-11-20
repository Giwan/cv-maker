import { createHandlers, registerBindings } from "./src/bindings.ts";
import {
  type BrowserWindow,
  browserWindowCtor,
  type MenuClickEvent,
  type MenuItem,
} from "./src/desktop.ts";
import { clearConcept } from "./src/session.ts";
import { readUiFile } from "./src/ui.ts";

const handlers = createHandlers();
const WindowCtor = browserWindowCtor();
const isDesktop = WindowCtor !== undefined;

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

const PAGES: Record<string, { file: string; title: string }> = {
  "/": { file: "index.html", title: "CV-maker" },
  "/beheer": { file: "beheer.html", title: "CV-maker — Vragen beheren" },
};

const cache = new Map<string, string>();

async function asset(name: string): Promise<string> {
  const hit = cache.get(name);
  if (hit !== undefined) return hit;
  const text = await readUiFile(name);
  cache.set(name, text);
  return text;
}

function extensionOf(path: string): string {
  const index = path.lastIndexOf(".");
  return index < 0 ? "" : path.slice(index);
}

// ---------------------------------------------------------------------------
// Transport-encodering (gedeeld met de webview; zie src/ui/app.js)
// ---------------------------------------------------------------------------

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function encode(value: unknown): unknown {
  if (value instanceof Uint8Array) return { __bytes: toBase64(value) };
  if (Array.isArray(value)) return value.map(encode);
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = encode(item);
    }
    return result;
  }
  return value;
}

function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.__bytes === "string") return fromBase64(record.__bytes);
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(record)) {
      result[key] = decode(item);
    }
    return result;
  }
  return value;
}

// ---------------------------------------------------------------------------
// Venster, afsluiten en menu
// ---------------------------------------------------------------------------

let win: BrowserWindow | null = null;
let allowClose = false;

function localUrl(pathname: string): string {
  const address = Deno.env.get("DENO_SERVE_ADDRESS") ?? "";
  const port = address.split(":").pop() ?? "";
  return `http://127.0.0.1:${port}${pathname}`;
}

async function closeApp(clear: boolean): Promise<void> {
  if (clear) await clearConcept();
  allowClose = true;
  win?.close();
}

/**
 * Vraagt de webview het afsluitscherm te tonen. Reageert de pagina niet (of is
 * er geen venster), dan valt de app terug op de native bevestiging.
 */
async function requestShutdown(): Promise<void> {
  if (!win) {
    await closeApp(true);
    return;
  }
  try {
    await win.executeJs("window.cvShutdown && window.cvShutdown()");
  } catch {
    const clear = confirm(
      "Gegevens wissen en afsluiten?\n\nOK = wissen en sluiten, Annuleren = bewaren en sluiten.",
    );
    await closeApp(clear);
  }
}

function setupWindow(ctor: NonNullable<typeof WindowCtor>): void {
  win = new ctor({
    title: "CV-maker",
    width: 1120,
    height: 900,
  });

  registerBindings(win, handlers);

  win.bind("closeApp", async (input: { clear?: boolean }) => {
    await closeApp(Boolean(input?.clear));
    return { ok: true as const };
  });

  win.addEventListener("close", (event: Event) => {
    if (allowClose) return;
    event.preventDefault();
    void requestShutdown();
  });

  const menu: MenuItem[] = [
    {
      submenu: {
        label: "CV-maker",
        items: [
          {
            item: {
              label: "Afsluiten",
              id: "quit",
              accelerator: "CmdOrCtrl+Q",
              enabled: true,
            },
          },
        ],
      },
    },
    {
      submenu: {
        label: "Vragen",
        items: [
          {
            item: {
              label: "Vragen beheren…",
              id: "beheer",
              accelerator: "CmdOrCtrl+Shift+E",
              enabled: true,
            },
          },
          {
            item: {
              label: "Terug naar de wizard",
              id: "wizard",
              accelerator: "CmdOrCtrl+1",
              enabled: true,
            },
          },
        ],
      },
    },
  ];

  try {
    win.setApplicationMenu(menu);
    win.addEventListener("menuclick", (event: Event) => {
      const id = (event as MenuClickEvent).detail?.id;
      if (id === "beheer") win?.navigate(localUrl("/beheer"));
      if (id === "wizard") win?.navigate(localUrl("/"));
      if (id === "quit") void requestShutdown();
    });
  } catch (error) {
    console.warn("Applicatiemenu niet beschikbaar:", error);
  }

  if (Deno.env.get("CV_SELFTEST") === "1") {
    // Alleen voor ontwikkel/CI: stuurt de wizard door de webview en logt het
    // resultaat. Nooit actief in een normale start.
    setTimeout(async () => {
      const { runSmokeTest } = await import("./src/selftest.ts");
      await runSmokeTest(win!);
      allowClose = true;
      win?.close();
    }, 3000);
  }
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

async function handleApi(request: Request): Promise<Response> {
  let body: { name?: string; args?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Ongeldig verzoek." }, {
      status: 400,
    });
  }
  const name = body.name ?? "";

  // In de browser-dev-modus is er geen venster om te sluiten; het wissen en
  // opslaan gebeurt wel, zodat de flow hetzelfde blijft.
  if (name === "closeApp") {
    const clear = Boolean(
      (body.args as { clear?: boolean } | undefined)?.clear,
    );
    if (clear) await clearConcept();
    return Response.json({ ok: true, result: { ok: true } });
  }

  const handler = (handlers as unknown as Record<string, unknown>)[name];
  if (typeof handler !== "function") {
    return Response.json({ ok: false, error: `Onbekende functie: ${name}` }, {
      status: 404,
    });
  }
  const args = Array.isArray(body.args) ? body.args.map(decode) : [];
  try {
    const result = await (handler as (...values: unknown[]) => unknown)(
      ...args,
    );
    return Response.json({ ok: true, result: encode(result) });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/api" && request.method === "POST") {
    if (isDesktop) {
      return Response.json(
        { ok: false, error: "Het API-transport is alleen voor ontwikkeling." },
        { status: 404 },
      );
    }
    return await handleApi(request);
  }

  const page = PAGES[url.pathname];
  if (page) {
    return new Response(await asset(page.file), {
      headers: {
        "content-type": CONTENT_TYPES[".html"],
        "cache-control": "no-store",
      },
    });
  }

  const name = url.pathname.replace(/^\/+/, "");
  if (name && !name.includes("..") && CONTENT_TYPES[extensionOf(name)]) {
    try {
      return new Response(await asset(name), {
        headers: {
          "content-type": CONTENT_TYPES[extensionOf(name)],
          "cache-control": "no-store",
        },
      });
    } catch {
      // Valt door naar de 404.
    }
  }

  return new Response("Niet gevonden", { status: 404 });
}

if (WindowCtor) setupWindow(WindowCtor);

Deno.serve(handle);
