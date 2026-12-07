import { assert, hasContent, isEmpty, isPresent } from "../src/guards.ts";

const DIST_ROOT = new URL("../dist/web-probe/", import.meta.url);
const PROJECT_BASE = "/simplecv/";
const ROOT_BASE = "/";
const INDEX_FILE = "index.html";
const WORKER_FILE = "sw.js";
const MANIFEST_FILE = "manifest.webmanifest";

function artifactPath(pathname: string): string {
  const withoutProjectBase = pathname.startsWith(PROJECT_BASE)
    ? pathname.slice(PROJECT_BASE.length)
    : pathname.replace(/^\/+/, "");
  const relative = isEmpty(withoutProjectBase)
    ? INDEX_FILE
    : withoutProjectBase;
  assert(!relative.split("/").includes(".."), "Onveilig artifactpad.");
  return relative;
}

function artifactUrl(path: string): URL {
  return new URL(path, DIST_ROOT);
}

async function readArtifact(path: string): Promise<Uint8Array> {
  return await Deno.readFile(artifactUrl(path));
}

async function readArtifactText(path: string): Promise<string> {
  return await Deno.readTextFile(artifactUrl(path));
}

function contentType(path: string): string {
  if (path.endsWith(".html")) return "text/html; charset=utf-8";
  if (path.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (path.endsWith(".css")) return "text/css; charset=utf-8";
  if (path.endsWith(".svg")) return "image/svg+xml";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webmanifest")) return "application/manifest+json";
  return "application/octet-stream";
}

async function serveArtifact(request: Request): Promise<Response> {
  const path = artifactPath(new URL(request.url).pathname);
  try {
    const bytes = await readArtifact(path);
    return new Response(bytes.buffer as ArrayBuffer, {
      headers: { "content-type": contentType(path) },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

function htmlReferences(html: string): string[] {
  return [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((match) =>
    match[1]
  );
}

function manifestReferences(manifest: Record<string, unknown>): string[] {
  const icons = manifest.icons;
  if (!Array.isArray(icons)) return [];
  return icons.flatMap((icon) => {
    if (typeof icon !== "object" || icon === null) return [];
    const source = (icon as { src?: unknown }).src;
    return typeof source === "string" ? [source.replace(/^\.\//, "")] : [];
  });
}

function assertRelativeHtml(html: string): void {
  assert(
    !/(?:src|href)="\/(?!\/)/.test(html),
    "De HTML gebruikt root-afhankelijke assetpaden.",
  );
  assert(
    hasContent(htmlReferences(html)),
    "De HTML bevat geen relatieve runtime-assets.",
  );
}

function assertRelativeManifest(manifest: Record<string, unknown>): void {
  assert(
    typeof manifest.start_url === "string" &&
      manifest.start_url.startsWith("./"),
    "manifest.start_url is niet relatief.",
  );
  assert(
    typeof manifest.scope === "string" && manifest.scope.startsWith("./"),
    "manifest.scope is niet relatief.",
  );
  assert(
    manifestReferences(manifest).every((path) => !path.startsWith("/")),
    "Een manifesticoon gebruikt een root-afhankelijk pad.",
  );
}

function assertRelativeWorker(worker: string): void {
  assert(
    worker.includes('"./"'),
    "De worker precachet de shell niet relatief.",
  );
  assert(
    !/"\/(?:assets|icons|index\.html|manifest\.webmanifest)/.test(worker),
    "De worker precachet root-afhankelijke paden.",
  );
}

async function assertNoProductionApi(files: string[]): Promise<void> {
  const scripts = files.filter((file) => file.endsWith(".js"));
  for (const script of scripts) {
    const source = await readArtifactText(script);
    assert(
      !source.includes('"/api') && !source.includes("'/api") &&
        !source.includes("`/api"),
      `${script} bevat een productieverwijzing naar /api.`,
    );
  }
}

async function assertStaticArtifact(): Promise<string[]> {
  const html = await readArtifactText(INDEX_FILE);
  const manifest = JSON.parse(await readArtifactText(MANIFEST_FILE)) as Record<
    string,
    unknown
  >;
  const worker = await readArtifactText(WORKER_FILE);
  assertRelativeHtml(html);
  assertRelativeManifest(manifest);
  assertRelativeWorker(worker);
  return [
    ...new Set([
      ...htmlReferences(html),
      ...manifestReferences(manifest),
      MANIFEST_FILE,
      WORKER_FILE,
    ]),
  ];
}

async function assertOk(url: string): Promise<void> {
  const response = await fetch(url);
  assert(
    Object.is(response.status, 200),
    `${url} gaf status ${response.status} in plaats van 200.`,
  );
  await response.arrayBuffer();
}

async function assertBasePath(port: number, base: string, files: string[]) {
  const origin = `http://127.0.0.1:${port}${base}`;
  await assertOk(origin);
  for (const file of files) await assertOk(`${origin}${file}`);
}

async function assertServedArtifact(files: string[]): Promise<void> {
  const server = Deno.serve(
    { hostname: "127.0.0.1", port: 0 },
    (request) => serveArtifact(request),
  );
  const address = server.addr;
  assert(
    isPresent(address) && "port" in address,
    "De testserver heeft geen poort.",
  );
  try {
    await assertBasePath(address.port, ROOT_BASE, files);
    await assertBasePath(address.port, PROJECT_BASE, files);
  } finally {
    await server.shutdown();
  }
}

const files = await assertStaticArtifact();
await assertNoProductionApi(files);
await assertServedArtifact(files);
console.log(
  `Static PWA artifact passed root and ${PROJECT_BASE} checks (${files.length} files).`,
);
