import { assert, isEmpty, isPresent } from "../src/guards.ts";

const CONTENT_TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const [directory, portText] = Deno.args;
assert(
  isPresent(directory),
  "Usage: deno run --allow-read --allow-net scripts/serve-static.ts <directory> [port]",
);

const root = await Deno.realPath(directory);
const port = isPresent(portText) ? Number(portText) : 8000;

function extensionOf(path: string): string {
  const dot = path.lastIndexOf(".");
  return dot === -1 ? "" : path.slice(dot);
}

function contentTypeOf(path: string): string {
  return CONTENT_TYPES[extensionOf(path)] ?? "application/octet-stream";
}

function requestFile(pathname: string): string {
  const relative = pathname.replace(/^\/+|\/+$/g, "");
  if (isEmpty(relative)) return "index.html";
  return relative.includes(".") ? relative : `${relative}/index.html`;
}

async function resolveRequestPath(pathname: string): Promise<string | null> {
  const file = await Deno.realPath(`${root}/${requestFile(pathname)}`).catch(
    () => null,
  );
  if (file === null || !file.startsWith(root)) return null;
  const stat = await Deno.stat(file).catch(() => null);
  return stat?.isFile === true ? file : null;
}

const server = Deno.serve({ hostname: "127.0.0.1", port }, async (request) => {
  const file = await resolveRequestPath(new URL(request.url).pathname);
  if (file === null) return new Response("Not found", { status: 404 });
  const bytes = await Deno.readFile(file);
  return new Response(bytes, {
    headers: { "content-type": contentTypeOf(file) },
  });
});

console.log(
  `Serving ${directory} at http://127.0.0.1:${server.addr.port}/ - Ctrl+C to stop.`,
);
