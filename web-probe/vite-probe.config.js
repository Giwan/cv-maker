import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const UI_ROOT = fileURLToPath(new URL("../src/ui-preact/", import.meta.url));
const OUTPUT_DIRECTORY = fileURLToPath(
  new URL("../dist/web-probe/", import.meta.url),
);
const CACHE_DIRECTORY = fileURLToPath(
  new URL("../dist/web-probe-cache/", import.meta.url),
);
const PREACT_PACKAGE = fileURLToPath(
  new URL("./node_modules/preact/", import.meta.url),
);
const PDF_LIB_PACKAGE = fileURLToPath(
  new URL("./node_modules/pdf-lib/es/index.js", import.meta.url),
);

function assetFiles(directory, base = directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return assetFiles(path, base);
    return [relative(base, path).replaceAll("\\", "/")];
  }).sort();
}

function cacheVersion(files) {
  const hash = createHash("sha256");
  files.forEach((file) => {
    hash.update(file);
    hash.update(readFileSync(join(OUTPUT_DIRECTORY, file)));
  });
  return hash.digest("hex").slice(0, 16);
}

function serviceWorkerSource(cacheName, files) {
  const urls = ["./", ...files.map((file) => `./${file}`)];
  return `const CACHE_NAME = "cv-maker-${cacheName}";
const PRECACHE_URLS = ${JSON.stringify(urls, null, 2)};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("cv-maker-") && !Object.is(key, CACHE_NAME))
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (Object.is(event.data?.type, "SKIP_WAITING")) self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (!Object.is(event.request.method, "GET") || !Object.is(url.origin, self.location.origin)) return;
  if (Object.is(event.request.mode, "navigate")) {
    event.respondWith(
      fetch(event.request)
        .then((response) => response.ok ? response : caches.match("./index.html"))
        .catch(() => caches.match("./index.html")),
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => cached ?? fetch(event.request)),
  );
});
`;
}

function simplecvPwaPlugin() {
  return {
    name: "simplecv-pwa",
    closeBundle() {
      const files = assetFiles(OUTPUT_DIRECTORY).filter((file) =>
        !Object.is(file, "sw.js")
      );
      const source = serviceWorkerSource(cacheVersion(files), files);
      writeFileSync(join(OUTPUT_DIRECTORY, "sw.js"), source);
    },
  };
}

export default defineConfig({
  root: UI_ROOT,
  cacheDir: CACHE_DIRECTORY,
  base: "./",
  publicDir: "public",
  resolve: {
    alias: {
      preact: PREACT_PACKAGE,
      "pdf-lib": PDF_LIB_PACKAGE,
    },
  },
  build: {
    outDir: OUTPUT_DIRECTORY,
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: "index.html",
    },
  },
  plugins: [simplecvPwaPlugin()],
  oxc: {
    jsx: {
      importSource: "preact",
    },
  },
});
