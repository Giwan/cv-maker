import { assert, hasContent, isEmpty, isPresent } from "../src/guards.ts";
import { hasExternalResourceReference } from "./html-resources.ts";

const OUTPUT_ROOT = new URL("../dist/pages/", import.meta.url);
const CHECKSUM_FILE = "SHA256SUMS.txt";
const FILE_LIST_FILE = "artifact-files.txt";
const ROOT_BASE = "/";
const PROJECT_BASE = "/cv-maker/";

async function readArtifactText(path: string): Promise<string> {
  return await Deno.readTextFile(new URL(path, OUTPUT_ROOT));
}

async function filesUnder(root: URL, prefix = ""): Promise<string[]> {
  const files: string[] = [];
  for await (const entry of Deno.readDir(root)) {
    const path = isEmpty(prefix) ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory) {
      files.push(...await filesUnder(new URL(`${entry.name}/`, root), path));
    } else if (entry.isFile) {
      files.push(path);
    }
  }
  return files;
}

function manifestFiles(list: string): string[] {
  return list.split("\n").filter((line) => hasContent(line)).sort();
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    bytes.buffer as ArrayBuffer,
  );
  return [...new Uint8Array(digest)].map((byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

async function assertExactFileSet(): Promise<string[]> {
  const expected = manifestFiles(await readArtifactText(FILE_LIST_FILE));
  const actual = (await filesUnder(OUTPUT_ROOT)).sort();
  assert(
    JSON.stringify(actual) === JSON.stringify(expected),
    `dist/pages bevat afwijkende bestanden.\nVerwacht: ${
      expected.join(", ")
    }\nWerkelijk: ${actual.join(", ")}`,
  );
  return expected.filter((file) => file !== FILE_LIST_FILE);
}

async function assertChecksums(): Promise<void> {
  const lines = manifestFiles(await readArtifactText(CHECKSUM_FILE));
  for (const line of lines) {
    const [hash, , path] = line.split(" ");
    assert(
      hasContent(hash) && hasContent(path),
      `Ongeldige checksumregel: ${line}`,
    );
    const bytes = await Deno.readFile(new URL(path, OUTPUT_ROOT));
    assert(
      Object.is(await sha256Hex(bytes), hash),
      `Checksum klopt niet voor ${path}.`,
    );
  }
}

function sitePages(files: string[]): string[] {
  return files.filter((file) =>
    file.endsWith("index.html") && !file.startsWith("app/")
  );
}

function internalHrefs(html: string): string[] {
  return [...html.matchAll(/href="([^"#][^"]*)"/g)].map((match) => match[1])
    .filter((href) =>
      !href.startsWith("http:") && !href.startsWith("https:") &&
      !href.startsWith("mailto:") && !href.startsWith("data:")
    );
}

function targetFile(page: string, href: string): string {
  const base = new URL(page, "https://artifact.local/");
  const target = new URL(href, base).pathname.replace(/^\/+/, "");
  return target.endsWith("/") || isEmpty(target)
    ? `${target}index.html`
    : target;
}

async function assertSiteHtml(files: string[]): Promise<void> {
  const known = new Set(files);
  for (const page of sitePages(files)) {
    const html = await readArtifactText(page);
    assert(!html.includes("<script"), `${page} bevat JavaScript.`);
    assert(!html.includes("<form"), `${page} bevat een formulier.`);
    assert(
      !hasExternalResourceReference(html),
      `${page} verwijst naar een externe bron.`,
    );
    assert(html.includes('lang="nl"'), `${page} heeft geen Nederlandse taal.`);
    assert(html.includes('href="#inhoud"'), `${page} heeft geen skip-link.`);
    assert(
      html.includes('rel="stylesheet" href="'),
      `${page} mist de stylesheet.`,
    );
    for (const href of internalHrefs(html)) {
      const target = targetFile(page, href);
      assert(known.has(target), `${page} verwijst naar ontbrekend ${href}.`);
    }
  }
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

function artifactPath(pathname: string): string {
  const withoutProjectBase = pathname.startsWith(PROJECT_BASE)
    ? pathname.slice(PROJECT_BASE.length)
    : pathname.replace(/^\/+/, "");
  const target = isEmpty(withoutProjectBase) || withoutProjectBase.endsWith("/")
    ? `${withoutProjectBase}index.html`
    : withoutProjectBase;
  assert(!target.split("/").includes(".."), "Onveilig artifactpad.");
  return target;
}

async function serveArtifact(request: Request): Promise<Response> {
  const path = artifactPath(new URL(request.url).pathname);
  try {
    const bytes = await Deno.readFile(new URL(path, OUTPUT_ROOT));
    return new Response(bytes.buffer as ArrayBuffer, {
      headers: { "content-type": contentType(path) },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

async function assertOk(url: string): Promise<void> {
  const response = await fetch(url);
  assert(
    Object.is(response.status, 200),
    `${url} gaf status ${response.status} in plaats van 200.`,
  );
  await response.arrayBuffer();
}

async function assertServedArtifact(): Promise<void> {
  const server = Deno.serve(
    { hostname: "127.0.0.1", port: 0 },
    (request) => serveArtifact(request),
  );
  const port = server.addr.port;
  try {
    for (const base of [ROOT_BASE, PROJECT_BASE]) {
      const origin = `http://127.0.0.1:${port}${base}`;
      for (
        const path of [
          "",
          "privacy-en-gegevens/",
          "download/",
          "app/",
          "app/sw.js",
          "app/manifest.webmanifest",
        ]
      ) {
        await assertOk(`${origin}${path}`);
      }
    }
  } finally {
    await server.shutdown();
  }
}

async function checkPagesArtifact(): Promise<void> {
  const files = await assertExactFileSet();
  assert(hasContent(files), "Het Pages-artefact bevat geen bestanden.");
  await assertChecksums();
  await assertSiteHtml(files);
  await assertServedArtifact();
  const appIndex = await readArtifactText("app/index.html");
  assert(isPresent(appIndex), "De app ontbreekt in het artefact.");
  console.log(
    `Pages-artefact passed root and ${PROJECT_BASE} checks (${files.length} files).`,
  );
}

await checkPagesArtifact();
