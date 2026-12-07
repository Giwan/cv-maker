import { createHandlers, registerBindings } from "./src/bindings.ts";
import { APP_NAME } from "./src/constants/app.ts";
import { BINDING } from "./src/constants/bindings.ts";
import { MENU_ID, PAGE, PREACT_PAGES } from "./src/constants/menu.ts";
import { WIZARD_BUNDLE_INDEX } from "./src/constants/wizard-bundle.ts";
import { ENV_VAR, SELFTEST_ENABLED } from "./src/constants/environment.ts";
import { bridgeHandler } from "./src/transport/bridge.ts";
import { browserWindowCtor } from "./src/desktop.ts";
import { clearConcept } from "./src/session.ts";
import { readEnv } from "./src/env.ts";
import { hasContent } from "./src/guards.ts";
import {
  isImmutableWizardAsset,
  isWizardBundleAssetPath,
  readWizardAsset,
  readWizardAssetBytes,
} from "./src/wizard-assets.ts";
import type {
  BrowserWindow,
  MenuClickEvent,
  MenuItem,
} from "./src/types/desktop.ts";

const handlers = createHandlers();
const WindowCtor = browserWindowCtor();

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
};

const NO_STORE = "no-store";
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

function extensionOf(path: string): string {
  const index = path.lastIndexOf(".");
  return index < 0 ? "" : path.slice(index);
}

function htmlResponse(body: string): Response {
  return new Response(body, {
    headers: {
      "content-type": CONTENT_TYPES[".html"],
      "cache-control": NO_STORE,
    },
  });
}

function assetResponse(
  body: string | Uint8Array,
  contentType: string,
  cacheControl: string = NO_STORE,
): Response {
  return new Response(
    typeof body === "string" ? body : body.buffer as ArrayBuffer,
    {
      headers: { "content-type": contentType, "cache-control": cacheControl },
    },
  );
}

function notFound(): Response {
  return new Response("Niet gevonden", { status: 404 });
}

function hasPathTraversal(name: string): boolean {
  return name.includes("..");
}

function bundleMissing(): Response {
  return new Response(
    "De wizardbundle ontbreekt. Draai eerst deno task build:web-probe.",
    { status: 503 },
  );
}

async function serveWizard(pathname: string): Promise<Response | null> {
  if (!(PREACT_PAGES as readonly string[]).includes(pathname)) return null;
  try {
    return htmlResponse(await readWizardAsset(WIZARD_BUNDLE_INDEX));
  } catch {
    return bundleMissing();
  }
}

function wizardAssetName(pathname: string): string {
  return pathname.slice(1);
}

function wizardCacheControl(name: string): string {
  return isImmutableWizardAsset(name) ? IMMUTABLE_CACHE : NO_STORE;
}

async function serveWizardAsset(pathname: string): Promise<Response | null> {
  if (!isWizardBundleAssetPath(pathname)) return null;
  const name = wizardAssetName(pathname);
  const contentType = CONTENT_TYPES[extensionOf(name)];
  if (!hasContent(name) || hasPathTraversal(name) || !contentType) return null;
  try {
    const body = await readWizardAssetBytes(name);
    return assetResponse(body, contentType, wizardCacheControl(name));
  } catch {
    return null;
  }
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

function questionsMenu(): MenuItem {
  return {
    submenu: {
      label: "Vragen",
      items: [
        menuItem("Vragen beheren…", MENU_ID.beheer, "CmdOrCtrl+Shift+E"),
        menuItem("Terug naar de wizard", MENU_ID.wizard, "CmdOrCtrl+1"),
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

async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  return await serveWizard(pathname) ??
    await serveWizardAsset(pathname) ??
    notFound();
}

if (WindowCtor) setupWindow(WindowCtor);

Deno.serve(handle);
