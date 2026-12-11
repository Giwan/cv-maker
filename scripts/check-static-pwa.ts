import { PAGES_PROJECT_BASE } from "../src/constants/artifacts.ts";
import { assert, hasContent, isRecord } from "../src/guards.ts";
import {
  INDEX_HTML_FILE,
  SERVICE_WORKER_FILE,
  WEB_MANIFEST_FILE,
} from "../src/constants/static-assets.ts";
import { loopbackHttpUrl } from "../src/network.ts";
import { assertOk, withArtifactServer } from "./artifact-server.ts";

const DIST_ROOT = new URL("../dist/web/", import.meta.url);
const PROJECT_BASE = PAGES_PROJECT_BASE;
const ROOT_BASE = "/";
const WORKER_FILE = SERVICE_WORKER_FILE;
const MANIFEST_FILE = WEB_MANIFEST_FILE;

function artifactUrl(path: string): URL {
  return new URL(path, DIST_ROOT);
}

async function readArtifactText(path: string): Promise<string> {
  return await Deno.readTextFile(artifactUrl(path));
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
    if (!isRecord(icon)) return [];
    return typeof icon.src === "string" ? [icon.src.replace(/^\.\//, "")] : [];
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
  const html = await readArtifactText(INDEX_HTML_FILE);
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

async function assertBasePath(port: number, base: string, files: string[]) {
  const origin = loopbackHttpUrl(port, base);
  await assertOk(origin);
  for (const file of files) await assertOk(`${origin}${file}`);
}

async function assertServedArtifact(files: string[]): Promise<void> {
  await withArtifactServer(DIST_ROOT, PROJECT_BASE, async (port) => {
    await assertBasePath(port, ROOT_BASE, files);
    await assertBasePath(port, PROJECT_BASE, files);
  });
}

const files = await assertStaticArtifact();
await assertNoProductionApi(files);
await assertServedArtifact(files);
console.log(
  `Static PWA artifact passed root and ${PROJECT_BASE} checks (${files.length} files).`,
);
