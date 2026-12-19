import { arrayBufferFromBytes } from "./src/binary.ts";
import { createHandlers, registerBindings } from "./src/bindings.ts";
import { APP_NAME } from "./src/constants/app.ts";
import { BINDING } from "./src/constants/bindings.ts";
import { MENU_ID, PAGE, PREACT_PAGES } from "./src/constants/menu.ts";
import { APP_BUNDLE_INDEX } from "./src/constants/app-bundle.ts";
import { ENV_VAR, SELFTEST_ENABLED } from "./src/constants/environment.ts";
import { HTTP_STATUS } from "./src/constants/http.ts";
import {
  APP_BUNDLE_CONTENT_TYPES,
  CACHE_CONTROL,
  CONTENT_TYPE,
  HTTP_HEADER,
} from "./src/constants/static-assets.ts";
import { bridgeHandler } from "./src/transport/bridge.ts";
import {
  DEFAULT_LOCALE,
  DUTCH_LOCALE,
  LOCALE_LAUNCH_PARAM,
} from "./src/constants/locale.ts";
import { browserWindowCtor } from "./src/desktop.ts";
import { clearConcept } from "./src/session.ts";
import { runSmokeTest } from "./src/selftest.ts";
import { readEnv } from "./src/env.ts";
import { localeOrDefault, stringsFor, urlWithLocale } from "./src/locales.ts";
import {
  hasContent,
  isPresent,
  isRecord,
  isString,
  orElse,
} from "./src/guards.ts";
import { loopbackHttpUrl } from "./src/network.ts";
import { hasPathTraversal } from "./src/paths.ts";
import { contentTypeForPath } from "./src/static-assets.ts";
import {
  isAppBundleAssetPath,
  isImmutableAppAsset,
  readAppAsset,
  readAppAssetBytes,
} from "./src/app-assets.ts";
import { applicationMenu } from "./src/runtime/desktop/application-menu.ts";
import {
  menuClickId,
  navigateWithWindowLocale,
} from "./src/runtime/desktop/menu-navigation.ts";
import { uiLocaleFromBindingInput } from "./src/runtime/desktop/ui-locale-binding.ts";
import type { BrowserWindow, MenuItem } from "./src/types/desktop.ts";
import type { Locale } from "./src/types/locale.ts";

const handlers = createHandlers();
const WindowCtor = browserWindowCtor();

function htmlResponse(body: string): Response {
  return new Response(body, {
    headers: {
      [HTTP_HEADER.contentType]: CONTENT_TYPE.html,
      [HTTP_HEADER.cacheControl]: CACHE_CONTROL.noStore,
    },
  });
}

function assetResponse(
  body: string | Uint8Array,
  contentType: string,
  cacheControl: string = CACHE_CONTROL.noStore,
): Response {
  return new Response(
    isString(body) ? body : arrayBufferFromBytes(body),
    {
      headers: {
        [HTTP_HEADER.contentType]: contentType,
        [HTTP_HEADER.cacheControl]: cacheControl,
      },
    },
  );
}

function notFound(locale: Locale): Response {
  return new Response(stringsFor(locale).server.notFound, {
    status: HTTP_STATUS.notFound,
  });
}

function bundleMissing(locale: Locale): Response {
  return new Response(
    stringsFor(locale).server.bundleMissing,
    { status: 503 },
  );
}

async function serveWizard(
  pathname: string,
  locale: Locale,
): Promise<Response | null> {
  if (!(PREACT_PAGES as readonly string[]).includes(pathname)) return null;
  try {
    return htmlResponse(await readAppAsset(APP_BUNDLE_INDEX));
  } catch {
    return bundleMissing(locale);
  }
}

function wizardAssetName(pathname: string): string {
  return pathname.slice(1);
}

function wizardCacheControl(name: string): string {
  return isImmutableAppAsset(name)
    ? CACHE_CONTROL.immutable
    : CACHE_CONTROL.noStore;
}

async function serveWizardAsset(pathname: string): Promise<Response | null> {
  if (!isAppBundleAssetPath(pathname)) return null;
  const name = wizardAssetName(pathname);
  const contentType = contentTypeForPath(name, APP_BUNDLE_CONTENT_TYPES);
  if (!hasContent(name) || hasPathTraversal(name) || !isPresent(contentType)) {
    return null;
  }
  try {
    const body = await readAppAssetBytes(name);
    return assetResponse(body, contentType, wizardCacheControl(name));
  } catch {
    return null;
  }
}

let win: BrowserWindow | null = null;
let allowClose = false;
let activeUiLocale: Locale = DEFAULT_LOCALE;

function localUrl(pathname: string): string {
  const address = readEnv(ENV_VAR.serveAddress);
  const port = orElse(address.split(":").pop(), "");
  return loopbackHttpUrl(port, pathname);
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
      stringsFor(activeUiLocale).shutdown.confirmFallbackQuestion,
    );
    await closeApp(clear);
  }
}

function navigateMenuPage(target: BrowserWindow, pathname: string): void {
  void navigateWithWindowLocale(target, localUrl(pathname)).catch((error) => {
    console.warn("Menu navigation failed:", error);
  });
}

function menuActions(): Record<string, (target: BrowserWindow) => void> {
  return {
    [MENU_ID.beheer]: (target) => navigateMenuPage(target, PAGE.beheer),
    [MENU_ID.wizard]: (target) => navigateMenuPage(target, PAGE.wizard),
    [MENU_ID.quit]: () => void requestShutdown(),
  };
}

function activeApplicationMenu(): MenuItem[] {
  return applicationMenu(stringsFor(activeUiLocale).menu);
}

function installMenu(target: BrowserWindow): void {
  try {
    target.setApplicationMenu(activeApplicationMenu());
  } catch (error) {
    console.warn("Application menu unavailable:", error);
    return;
  }
  const actions = menuActions();
  target.addEventListener("menuclick", (event: Event) => {
    const id = menuClickId(event);
    if (!isPresent(id)) return;
    actions[id]?.(target);
  });
}

function installLocaleBinding(target: BrowserWindow): void {
  target.bind(
    BINDING.setUiLocale,
    bridgeHandler((input: unknown) => {
      activeUiLocale = uiLocaleFromBindingInput(input);
      target.setApplicationMenu(activeApplicationMenu());
      return { ok: true as const };
    }),
  );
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
    target.navigate(urlWithLocale(localUrl(PAGE.wizard), DUTCH_LOCALE));
    await runSmokeTest(target);
    allowClose = true;
    target.close();
  }, 3000);
}

function requestsClear(input: unknown): boolean {
  const clear = isRecord(input) ? input.clear : false;
  return typeof clear === "boolean" ? clear : false;
}

function setupWindow(ctor: NonNullable<typeof WindowCtor>): void {
  win = new ctor({ title: APP_NAME, width: 1120, height: 900 });
  registerBindings(win, handlers);
  installCloseGuard(win);
  installMenu(win);
  installLocaleBinding(win);
  win.bind(
    BINDING.closeApp,
    bridgeHandler(async (input: unknown) => {
      const clear = requestsClear(input);
      await closeApp(clear);
      return { ok: true as const };
    }),
  );
  maybeRunSelftest(win);
}

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const locale = localeOrDefault(url.searchParams.get(LOCALE_LAUNCH_PARAM));
  return await serveWizard(url.pathname, locale) ??
    await serveWizardAsset(url.pathname) ??
    notFound(locale);
}

if (WindowCtor) setupWindow(WindowCtor);

Deno.serve(handle);
