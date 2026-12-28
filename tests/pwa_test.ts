import { assert, assertEquals } from "./assert.ts";
import { PAGES_PROJECT_BASE } from "../src/constants/artifacts.ts";
import { PWA_SKIP_WAITING_MESSAGE } from "../src/constants/pwa.ts";
import {
  APP_BUNDLE_CONTENT_TYPES,
  INDEX_HTML_FILE,
} from "../src/constants/static-assets.ts";
import {
  APP_BUNDLE_DIRECTORY_PREFIXES,
  APP_BUNDLE_ROOT_FILES,
} from "../src/constants/app-bundle.ts";
import { flushBeforePwaUpdate } from "../src/application/pwa-update-preparation.ts";
import { registerServiceWorkerUpdate } from "../src/ui-preact/register-service-worker.ts";
import type {
  PwaRegistration,
  PwaServiceWorker,
  PwaServiceWorkerContainer,
} from "../src/types/pwa.ts";

async function text(path: string): Promise<string> {
  return await Deno.readTextFile(path);
}

Deno.test("pwa manifest: install metadata and required icons are present", async () => {
  const manifest = JSON.parse(
    await text("src/ui-preact/public/manifest.webmanifest"),
  ) as {
    name: string;
    short_name: string;
    start_url: string;
    scope: string;
    display: string;
    background_color: string;
    theme_color: string;
    icons: Array<{ sizes: string; purpose?: string }>;
  };

  assertEquals(manifest.name, "CV-Maker");
  assertEquals(manifest.short_name, "CV-Maker");
  assertEquals(manifest.start_url, "./");
  assertEquals(manifest.scope, "./");
  assertEquals(manifest.display, "standalone");
  assertEquals(manifest.background_color, "#F5F5F7");
  assertEquals(manifest.theme_color, "#F5F5F7");
  assert(manifest.icons.some((icon) => icon.sizes === "192x192"));
  assert(manifest.icons.some((icon) => icon.sizes === "512x512"));
  assert(manifest.icons.some((icon) => icon.purpose === "maskable"));
});

Deno.test("pwa html: manifest, theme colour and apple icon are linked", async () => {
  const html = await text("src/ui-preact/index.html");

  assert(html.includes('rel="manifest"'));
  assert(
    html.includes('<meta name="theme-color" content="#F5F5F7"'),
  );
  assert(
    html.includes('<meta name="theme-color" content="#131315"'),
  );
  assert(html.includes('rel="apple-touch-icon"'));
  assert(html.includes('href="../../site/design-tokens.css"'));
  assert(html.includes('href="../ui/app-styles.css"'));
  assert(
    html.indexOf("design-tokens.css") < html.indexOf("../ui/app-styles.css"),
    "De gedeelde spacing-tokens moeten voor app-styles.css laden",
  );
});

Deno.test("pwa build: the service worker precaches the real hashed output", async () => {
  const config = await text("web/vite.config.js");

  assert(config.includes("cache.addAll(PRECACHE_URLS)"));
  assert(config.includes('key.startsWith("cv-maker-")'));
  assert(config.includes("response.ok ? response : caches.match"));
  assert(config.includes("createHash"));
  assert(config.includes("writeFileSync"));
  assert(!config.includes("Deno.writeTextFileSync"));
});

Deno.test("pwa server: root worker, manifest and binary icons are bundle assets", async () => {
  const main = await text("main.ts");

  assertEquals([...APP_BUNDLE_ROOT_FILES], [
    `/${INDEX_HTML_FILE}`,
    "/manifest.webmanifest",
    "/sw.js",
  ]);
  assertEquals([...APP_BUNDLE_DIRECTORY_PREFIXES], ["/assets/", "/icons/"]);
  assertEquals(APP_BUNDLE_CONTENT_TYPES[".png"], "image/png");
  assertEquals(APP_BUNDLE_CONTENT_TYPES[".woff2"], "font/woff2");
  assert(main.includes("APP_BUNDLE_CONTENT_TYPES"));
  assert(main.includes("contentTypeForPath"));
  assert(main.includes("readAppAssetBytes"));
});

function updateHarness() {
  const messages: unknown[] = [];
  const listeners = new Map<string, () => void>();
  let available = 0;
  let controlled = 0;
  const worker: PwaServiceWorker = {
    postMessage: (message) => messages.push(message),
  };
  const registration: PwaRegistration = {
    installing: null,
    waiting: worker,
    addEventListener: (type, listener) => listeners.set(type, listener),
  };
  const container: PwaServiceWorkerContainer = {
    controller: {},
    register: () => Promise.resolve(registration),
    addEventListener: (type, listener) => listeners.set(type, listener),
  };
  return {
    messages,
    listeners,
    container,
    controlled: () => controlled,
    available: () => available,
    options: {
      onAvailable: () => available += 1,
      onControlled: () => controlled += 1,
    },
  };
}

Deno.test("pwa update: an update waits for the user and posts skip-waiting only after confirmation", async () => {
  const harness = updateHarness();
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    value: { serviceWorker: harness.container },
    configurable: true,
  });

  try {
    const controller = registerServiceWorkerUpdate({
      ...harness.options,
    });
    await Promise.resolve();
    await Promise.resolve();

    assert(controller !== null);
    assertEquals(harness.available(), 1);
    assertEquals(harness.messages, []);
    controller?.applyUpdate();
    assertEquals(harness.messages, [{ type: PWA_SKIP_WAITING_MESSAGE }]);
    harness.listeners.get("controllerchange")?.();
    assertEquals(harness.controlled(), 1);
  } finally {
    if (original) Object.defineProperty(globalThis, "navigator", original);
  }
});

async function microtasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

Deno.test("pwa update: activation preparation waits for the storage queue to settle", async () => {
  let releaseStorage!: () => void;
  let saveFlushed = false;
  let settled = false;
  const preparation = flushBeforePwaUpdate(
    () => {
      saveFlushed = true;
      return Promise.resolve();
    },
    () =>
      new Promise<void>((resolve) => {
        releaseStorage = () => {
          settled = true;
          resolve();
        };
      }),
  );

  await microtasks();
  assertEquals(saveFlushed, true);
  assertEquals(settled, false);
  let finished = false;
  void preparation.then(() => {
    finished = true;
  });
  await microtasks();
  assertEquals(finished, false);
  releaseStorage();
  await preparation;
  await microtasks();
  assertEquals(finished, true);
});

Deno.test("pwa update: a synchronous flush failure does not skip storage settling", async () => {
  let settled = false;
  await flushBeforePwaUpdate(
    () => {
      throw new Error("save unavailable");
    },
    () => {
      settled = true;
      return Promise.resolve();
    },
  );

  assertEquals(settled, true);
});

Deno.test("pwa update dialog: small viewports keep the confirmation reachable", async () => {
  const styles = await text("src/ui/app-styles.css");
  const backdrop = styles.match(
    /dialog\.dialog::backdrop\s*\{[^}]+\}/,
  )?.[0] ?? "";
  const dialog = styles.match(/\.dialog\s*\{[^}]+\}/)?.[0] ?? "";

  assert(backdrop.includes("overscroll-behavior: contain"));
  assert(
    dialog.includes(
      "width: min(var(--measure-dialog), calc(100% - var(--space-8)))",
    ),
  );
  assert(dialog.includes("max-height: calc(100dvh - var(--space-8))"));
  assert(dialog.includes("overflow-y: auto"));
});

Deno.test("pwa artifact check: the repeatable root/subpath task is wired", async () => {
  const config = JSON.parse(await text("deno.json")) as {
    tasks: Record<string, string>;
  };
  const script = await text("scripts/check-static-pwa.ts");

  assert(config.tasks["pwa:check"]?.includes("check-static-pwa.ts"));
  assertEquals(PAGES_PROJECT_BASE, "/cv-maker/");
  assert(script.includes("PAGES_PROJECT_BASE"));
  assert(script.includes("assertNoProductionApi"));
});
