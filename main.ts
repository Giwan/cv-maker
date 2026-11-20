import { createHandlers, registerBindings } from "./src/bindings.ts";
import { bridgeHandler } from "./src/transport/bridge.ts";
import { browserWindowCtor } from "./src/desktop.ts";
import { clearConcept } from "./src/session.ts";
import { decodeValue, encodeValue } from "./src/transport/encoding.ts";
import type {
  BrowserWindow,
  MenuClickEvent,
  MenuItem,
} from "./src/types/desktop.ts";
import type { ApiCall } from "./src/types/api.ts";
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

const PAGES: Record<string, string> = {
  "/": "index.html",
  "/beheer": "beheer.html",
};

// ---------------------------------------------------------------------------
// Statische bestanden
// ---------------------------------------------------------------------------

const assetCache = new Map<string, string>();

async function asset(name: string): Promise<string> {
  const cached = assetCache.get(name);
  if (cached !== undefined) return cached;
  const text = await readUiFile(name);
  assetCache.set(name, text);
  return text;
}

function extensionOf(path: string): string {
  const index = path.lastIndexOf(".");
  return index < 0 ? "" : path.slice(index);
}

function htmlResponse(body: string): Response {
  return new Response(body, {
    headers: {
      "content-type": CONTENT_TYPES[".html"],
      "cache-control": "no-store",
    },
  });
}

function assetResponse(body: string, contentType: string): Response {
  return new Response(body, {
    headers: { "content-type": contentType, "cache-control": "no-store" },
  });
}

function notFound(): Response {
  return new Response("Niet gevonden", { status: 404 });
}

async function servePage(pathname: string): Promise<Response | null> {
  const file = PAGES[pathname];
  if (!file) return null;
  return htmlResponse(await asset(file));
}

/** Serveert een willekeurig UI-bestand uit `src/ui/`, of `null` bij onbekend. */
async function serveAsset(pathname: string): Promise<Response | null> {
  const name = pathname.replace(/^\/+/, "");
  if (!name || name.includes("..")) return null;
  const contentType = CONTENT_TYPES[extensionOf(name)];
  if (!contentType) return null;
  try {
    return assetResponse(await asset(name), contentType);
  } catch {
    return null;
  }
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

/** Menukeuzes als tabel: één regel per actie (declaratieve dispatch). */
function menuActions(): Record<string, (target: BrowserWindow) => void> {
  return {
    beheer: (target) => target.navigate(localUrl("/beheer")),
    wizard: (target) => target.navigate(localUrl("/")),
    quit: () => void requestShutdown(),
  };
}

function buildApplicationMenu(): MenuItem[] {
  return [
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
}

function installMenu(target: BrowserWindow): void {
  try {
    target.setApplicationMenu(buildApplicationMenu());
  } catch (error) {
    console.warn("Applicatiemenu niet beschikbaar:", error);
    return;
  }
  const actions = menuActions();
  target.addEventListener("menuclick", (event: Event) => {
    const id = (event as MenuClickEvent).detail?.id;
    actions[id]?.(target);
  });
}

/** Vangt het sluiten af en toont eerst het afsluitscherm in de webview. */
function installCloseGuard(target: BrowserWindow): void {
  target.addEventListener("close", (event: Event) => {
    if (allowClose) return;
    event.preventDefault();
    void requestShutdown();
  });
}

/**
 * Alleen voor ontwikkel/CI (`CV_SELFTEST=1`): stuurt de wizard door de webview
 * en logt het resultaat. Nooit actief in een normale start.
 */
function maybeRunSelftest(target: BrowserWindow): void {
  if (Deno.env.get("CV_SELFTEST") !== "1") return;
  setTimeout(async () => {
    const { runSmokeTest } = await import("./src/selftest.ts");
    await runSmokeTest(target);
    allowClose = true;
    target.close();
  }, 3000);
}

function setupWindow(ctor: NonNullable<typeof WindowCtor>): void {
  win = new ctor({ title: "CV-maker", width: 1120, height: 900 });
  registerBindings(win, handlers);
  installCloseGuard(win);
  installMenu(win);
  win.bind(
    "closeApp",
    bridgeHandler(async (input: unknown) => {
      const clear = Boolean((input as { clear?: boolean } | undefined)?.clear);
      await closeApp(clear);
      return { ok: true as const };
    }),
  );
  maybeRunSelftest(win);
}

// ---------------------------------------------------------------------------
// API (alleen in browser-dev; de desktop gebruikt bindings)
// ---------------------------------------------------------------------------

async function readApiCall(request: Request): Promise<ApiCall | null> {
  try {
    const body = await request.json() as { name?: string; args?: unknown };
    return {
      name: body.name ?? "",
      args: Array.isArray(body.args) ? body.args.map(decodeValue) : [],
    };
  } catch {
    return null;
  }
}

function handlerFor(name: string): ((...args: never[]) => unknown) | null {
  const handler = (handlers as unknown as Record<string, unknown>)[name];
  return typeof handler === "function"
    ? handler as (...args: never[]) => unknown
    : null;
}

/** In browser-dev is er geen venster om te sluiten; concept wissen blijft. */
async function handleCloseAppRequest(args: unknown[]): Promise<Response> {
  const clear = Boolean((args[0] as { clear?: boolean } | undefined)?.clear);
  if (clear) await clearConcept();
  return Response.json({ ok: true, result: { ok: true } });
}

async function invokeHandler(
  handler: (...args: never[]) => unknown,
  args: unknown[],
): Promise<Response> {
  try {
    const result = await handler(...(args as never[]));
    return Response.json({ ok: true, result: encodeValue(result) });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

async function handleApi(request: Request): Promise<Response> {
  const call = await readApiCall(request);
  if (!call) {
    return Response.json({ ok: false, error: "Ongeldig verzoek." }, {
      status: 400,
    });
  }
  if (call.name === "closeApp") return await handleCloseAppRequest(call.args);
  const handler = handlerFor(call.name);
  if (!handler) {
    return Response.json(
      { ok: false, error: `Onbekende functie: ${call.name}` },
      { status: 404 },
    );
  }
  return await invokeHandler(handler, call.args);
}

async function serveApi(
  request: Request,
  pathname: string,
): Promise<Response | null> {
  if (pathname !== "/api" || request.method !== "POST") return null;
  if (isDesktop) {
    return Response.json(
      { ok: false, error: "Het API-transport is alleen voor ontwikkeling." },
      { status: 404 },
    );
  }
  return await handleApi(request);
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  return await serveApi(request, pathname) ??
    await servePage(pathname) ??
    await serveAsset(pathname) ??
    notFound();
}

if (WindowCtor) setupWindow(WindowCtor);

Deno.serve(handle);
