import { MIME_JPEG, MIME_PDF, MIME_PNG } from "./media.ts";

export const INDEX_HTML_FILE = "index.html";

export const SERVICE_WORKER_FILE = "sw.js";

export const WEB_MANIFEST_FILE = "manifest.webmanifest";

export const CONTENT_TYPE = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  javascript: "text/javascript; charset=utf-8",
  svg: "image/svg+xml",
  json: "application/json; charset=utf-8",
  manifest: "application/manifest+json; charset=utf-8",
  png: MIME_PNG,
  icon: "image/x-icon",
  jpeg: MIME_JPEG,
  pdf: MIME_PDF,
  text: "text/plain; charset=utf-8",
  webp: "image/webp",
  woff: "font/woff",
  woff2: "font/woff2",
  unknown: "application/octet-stream",
} as const;

export const STATIC_CONTENT_TYPES: Record<string, string> = {
  ".css": CONTENT_TYPE.css,
  ".html": CONTENT_TYPE.html,
  ".ico": CONTENT_TYPE.icon,
  ".jpeg": CONTENT_TYPE.jpeg,
  ".jpg": CONTENT_TYPE.jpeg,
  ".js": CONTENT_TYPE.javascript,
  ".json": CONTENT_TYPE.json,
  ".map": CONTENT_TYPE.json,
  ".mjs": CONTENT_TYPE.javascript,
  ".pdf": CONTENT_TYPE.pdf,
  ".png": CONTENT_TYPE.png,
  ".svg": CONTENT_TYPE.svg,
  ".txt": CONTENT_TYPE.text,
  ".webmanifest": CONTENT_TYPE.manifest,
  ".webp": CONTENT_TYPE.webp,
  ".woff": CONTENT_TYPE.woff,
  ".woff2": CONTENT_TYPE.woff2,
};

const APP_BUNDLE_EXTENSIONS = [
  ".html",
  ".css",
  ".js",
  ".svg",
  ".json",
  ".webmanifest",
  ".png",
  ".woff2",
] as const;

function contentTypesFor(
  extensions: readonly string[],
): Record<string, string> {
  return Object.fromEntries(
    extensions.map((extension) => [extension, STATIC_CONTENT_TYPES[extension]]),
  );
}

export const APP_BUNDLE_CONTENT_TYPES: Record<string, string> = contentTypesFor(
  APP_BUNDLE_EXTENSIONS,
);

export const HTTP_HEADER = {
  cacheControl: "cache-control",
  contentType: "content-type",
} as const;

export const CACHE_CONTROL = {
  immutable: "public, max-age=31536000, immutable",
  noStore: "no-store",
} as const;
