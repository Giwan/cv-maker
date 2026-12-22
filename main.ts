import { arrayBufferFromBytes } from "./src/binary.ts";
import { createHandlers } from "./src/bindings.ts";
import { APP_BUNDLE_INDEX } from "./src/constants/app-bundle.ts";
import { HTTP_STATUS } from "./src/constants/http.ts";
import { LOCALE_LAUNCH_PARAM } from "./src/constants/locale.ts";
import { PREACT_PAGES } from "./src/constants/menu.ts";
import {
  APP_BUNDLE_CONTENT_TYPES,
  CACHE_CONTROL,
  CONTENT_TYPE,
  HTTP_HEADER,
} from "./src/constants/static-assets.ts";
import { browserWindowCtor } from "./src/desktop.ts";
import { assert, hasContent, isPresent, isString } from "./src/guards.ts";
import { localeOrDefault, stringsFor } from "./src/locales.ts";
import { hasPathTraversal } from "./src/paths.ts";
import { contentTypeForPath } from "./src/static-assets.ts";
import {
  isAppBundleAssetPath,
  isImmutableAppAsset,
  readAppAsset,
  readAppAssetBytes,
} from "./src/app-assets.ts";
import { createDesktopApp } from "./src/runtime/desktop/desktop-app.ts";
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

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const locale = localeOrDefault(url.searchParams.get(LOCALE_LAUNCH_PARAM));
  return await serveWizard(url.pathname, locale) ??
    await serveWizardAsset(url.pathname) ??
    notFound(locale);
}

function serverPort(server: Deno.HttpServer): number {
  const address = server.addr;
  assert("port" in address, "Expected a TCP server address");
  return address.port;
}

const server = Deno.serve(handle);

if (WindowCtor) {
  createDesktopApp({
    windowConstructor: WindowCtor,
    handlers,
    port: serverPort(server),
  });
}
