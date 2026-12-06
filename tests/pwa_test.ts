import { assert, assertEquals } from "./assert.ts";
import { PWA_SKIP_WAITING_MESSAGE } from "../src/constants/pwa.ts";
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
    icons: Array<{ sizes: string; purpose?: string }>;
  };

  assertEquals(manifest.name, "CV-Maker");
  assertEquals(manifest.short_name, "CV-Maker");
  assertEquals(manifest.start_url, "./");
  assertEquals(manifest.scope, "./");
  assertEquals(manifest.display, "standalone");
  assert(manifest.icons.some((icon) => icon.sizes === "192x192"));
  assert(manifest.icons.some((icon) => icon.sizes === "512x512"));
  assert(manifest.icons.some((icon) => icon.purpose === "maskable"));
});

Deno.test("pwa html: manifest, theme colour and apple icon are linked", async () => {
  const html = await text("src/ui-preact/index.html");

  assert(html.includes('rel="manifest"'));
  assert(html.includes('name="theme-color"'));
  assert(html.includes('rel="apple-touch-icon"'));
});

Deno.test("pwa build: the service worker precaches the real hashed output", async () => {
  const config = await text("web-probe/vite-probe.config.js");

  assert(config.includes("cache.addAll(PRECACHE_URLS)"));
  assert(config.includes("createHash"));
  assert(config.includes("writeFileSync"));
  assert(!config.includes("Deno.writeTextFileSync"));
});

Deno.test("pwa server: root worker, manifest and binary icons are bundle assets", async () => {
  const constants = await text("src/constants/wizard-bundle.ts");
  const main = await text("main.ts");

  assert(constants.includes('"/sw.js"'));
  assert(constants.includes('"/manifest.webmanifest"'));
  assert(constants.includes('"/index.html"'));
  assert(constants.includes('"/icons/"'));
  assert(main.includes('".png": "image/png"'));
  assert(main.includes("readWizardAssetBytes"));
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
