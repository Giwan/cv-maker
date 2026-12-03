import { createHandlers, registerBindings } from "./src/bindings.ts";
import { APP_NAME } from "./src/constants/app.ts";
import { BINDING } from "./src/constants/bindings.ts";
import { ASSET_PATH, MENU_ID, PAGE } from "./src/constants/menu.ts";
import { PROBE_PATH, PROBE_REDIRECT_PATH } from "./src/constants/probe.ts";
import {
  API_PATH,
  ENV_VAR,
  HTTP_METHOD,
  SELFTEST_ENABLED,
} from "./src/constants/environment.ts";
import { bridgeHandler } from "./src/transport/bridge.ts";
import { browserWindowCtor } from "./src/desktop.ts";
import { clearConcept } from "./src/session.ts";
import { readEnv } from "./src/env.ts";
import { hasContent, isError, isPresent } from "./src/guards.ts";
import { isImmutableProbeAsset, readProbeAsset } from "./src/probe-assets.ts";
import { decodeValue, encodeValue } from "./src/transport/encoding.ts";
import type {
  BrowserWindow,
  MenuClickEvent,
  MenuItem,
} from "./src/types/desktop.ts";
import type { ApiCall } from "./src/types/api.ts";
import { readAppScripts, readFieldScripts, readUiFile } from "./src/ui.ts";
import { renderConstantsScript } from "./src/ui-constants.ts";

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
  [PAGE.wizard]: "index.html",
  [PAGE.beheer]: "beheer.html",
};

const assetCache = new Map<string, string>();

async function asset(name: string): Promise<string> {
  const cached = assetCache.get(name);
  if (isPresent(cached)) return cached;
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

const NO_STORE = "no-store";
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

function assetResponse(
  body: string,
  contentType: string,
  cacheControl: string = NO_STORE,
): Response {
  return new Response(body, {
    headers: { "content-type": contentType, "cache-control": cacheControl },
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

const GENERATED_ASSETS = new Map<string, () => string | Promise<string>>([
  [ASSET_PATH.constants, renderConstantsScript],
  [ASSET_PATH.fields, readFieldScripts],
  [ASSET_PATH.app, readAppScripts],
]);

async function serveGenerated(pathname: string): Promise<Response | null> {
  const build = GENERATED_ASSETS.get(pathname);
  if (!build) return null;
  return assetResponse(await build(), CONTENT_TYPES[".js"]);
}

function hasPathTraversal(name: string): boolean {
  return name.includes("..");
}

async function serveAsset(pathname: string): Promise<Response | null> {
  const name = pathname.replace(/^\/+/, "");
  if (!name || hasPathTraversal(name)) return null;
  const contentType = CONTENT_TYPES[extensionOf(name)];
  if (!contentType) return null;
  try {
    return assetResponse(await asset(name), contentType);
  } catch {
    return null;
  }
}

function isUiProbeEnabled(): boolean {
  return hasContent(readEnv(ENV_VAR.uiProbe));
}

function redirectToProbe(): Response {
  return new Response(null, {
    status: 308,
    headers: { location: PROBE_PATH },
  });
}

function probeAssetName(pathname: string): string {
  if (pathname === PROBE_PATH) return "probe.html";
  return pathname.slice(PROBE_PATH.length);
}

async function serveProbeAsset(name: string): Promise<Response | null> {
  const contentType = CONTENT_TYPES[extensionOf(name)];
  if (!hasContent(name) || hasPathTraversal(name) || !contentType) return null;
  try {
    const body = await readProbeAsset(name);
    return assetResponse(body, contentType, probeCacheControl(name));
  } catch {
    return null;
  }
}

function probeCacheControl(name: string): string {
  return isImmutableProbeAsset(name) ? IMMUTABLE_CACHE : NO_STORE;
}

async function serveProbe(pathname: string): Promise<Response | null> {
  if (!isUiProbeEnabled()) return null;
  if (pathname === PROBE_REDIRECT_PATH) return redirectToProbe();
  if (!pathname.startsWith(PROBE_PATH)) return null;
  return await serveProbeAsset(probeAssetName(pathname));
}

let win: BrowserWindow | null = null;
let allowClose = false;

function localUrl(pathname: string): string {
  const address = readEnv(ENV_VAR.serveAddress);
  const port = address.split(":").pop() ?? "";
  return `http://127.0.0.1:${port}${pathname}`;
}

async function closeApp(clear: boolean): Promise<void> {
  if (clear) await clearConcept();
  allowClose = true;
  win?.close();
}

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

function menuActions(): Record<string, (target: BrowserWindow) => void> {
  return {
    [MENU_ID.beheer]: (target) => target.navigate(localUrl(PAGE.beheer)),
    [MENU_ID.wizard]: (target) => target.navigate(localUrl(PAGE.wizard)),
    [MENU_ID.probe]: (target) => target.navigate(localUrl(PROBE_PATH)),
    [MENU_ID.quit]: () => void requestShutdown(),
  };
}

function menuItem(label: string, id: string, accelerator: string): MenuItem {
  return { item: { label, id, accelerator, enabled: true } };
}

function appMenu(): MenuItem {
  return {
    submenu: {
      label: APP_NAME,
      items: [menuItem("Afsluiten", MENU_ID.quit, "CmdOrCtrl+Q")],
    },
  };
}

function probeMenuItems(): MenuItem[] {
  if (!isUiProbeEnabled()) return [];
  return [menuItem("Profielprobe", MENU_ID.probe, "CmdOrCtrl+3")];
}

function questionsMenu(): MenuItem {
  return {
    submenu: {
      label: "Vragen",
      items: [
        menuItem("Vragen beheren…", MENU_ID.beheer, "CmdOrCtrl+Shift+E"),
        menuItem("Terug naar de wizard", MENU_ID.wizard, "CmdOrCtrl+1"),
        ...probeMenuItems(),
      ],
    },
  };
}

function buildApplicationMenu(): MenuItem[] {
  return [appMenu(), questionsMenu()];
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

function installCloseGuard(target: BrowserWindow): void {
  target.addEventListener("close", (event: Event) => {
    if (allowClose) return;
    event.preventDefault();
    void requestShutdown();
  });
}

function maybeRunSelftest(target: BrowserWindow): void {
  if (readEnv(ENV_VAR.selftest) !== SELFTEST_ENABLED) return;
  setTimeout(async () => {
    const { runSmokeTest } = await import("./src/selftest.ts");
    await runSmokeTest(target);
    allowClose = true;
    target.close();
  }, 3000);
}

function setupWindow(ctor: NonNullable<typeof WindowCtor>): void {
  win = new ctor({ title: APP_NAME, width: 1120, height: 900 });
  registerBindings(win, handlers);
  installCloseGuard(win);
  installMenu(win);
  win.bind(
    BINDING.closeApp,
    bridgeHandler(async (input: unknown) => {
      const clear = Boolean((input as { clear?: boolean } | undefined)?.clear);
      await closeApp(clear);
      return { ok: true as const };
    }),
  );
  maybeRunSelftest(win);
}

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
    const message = isError(error) ? error.message : String(error);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

function isCloseAppCall(name: string): boolean {
  return name === BINDING.closeApp;
}

async function handleApi(request: Request): Promise<Response> {
  const call = await readApiCall(request);
  if (!call) {
    return Response.json({ ok: false, error: "Ongeldig verzoek." }, {
      status: 400,
    });
  }
  if (isCloseAppCall(call.name)) {
    return await handleCloseAppRequest(call.args);
  }
  const handler = handlerFor(call.name);
  if (!handler) {
    return Response.json(
      { ok: false, error: `Onbekende functie: ${call.name}` },
      { status: 404 },
    );
  }
  return await invokeHandler(handler, call.args);
}

function isApiPost(pathname: string, method: string): boolean {
  return pathname === API_PATH && method === HTTP_METHOD.post;
}

async function serveApi(
  request: Request,
  pathname: string,
): Promise<Response | null> {
  if (!isApiPost(pathname, request.method)) return null;
  if (isDesktop) {
    return Response.json(
      { ok: false, error: "Het API-transport is alleen voor ontwikkeling." },
      { status: 404 },
    );
  }
  return await handleApi(request);
}

async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  return await serveApi(request, pathname) ??
    await serveGenerated(pathname) ??
    await serveProbe(pathname) ??
    await servePage(pathname) ??
    await serveAsset(pathname) ??
    notFound();
}

if (WindowCtor) setupWindow(WindowCtor);

Deno.serve(handle);
