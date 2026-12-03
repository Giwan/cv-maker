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

export default defineConfig({
  root: UI_ROOT,
  cacheDir: CACHE_DIRECTORY,
  base: "./",
  publicDir: false,
  resolve: {
    alias: {
      preact: PREACT_PACKAGE,
    },
  },
  build: {
    outDir: OUTPUT_DIRECTORY,
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: "probe.html",
    },
  },
  oxc: {
    jsx: {
      importSource: "preact",
    },
  },
});
