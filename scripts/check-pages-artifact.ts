import {
  ARTIFACT_FILE,
  PAGES_APP_PREFIX,
  PAGES_PROJECT_BASE,
} from "../src/constants/artifacts.ts";
import { APP_BUNDLE_ROOT_FILES } from "../src/constants/app-bundle.ts";
import { PUBLIC_SITE_PAGES } from "../src/constants/public-site.ts";
import { assert, hasContent, isEmpty, isPresent } from "../src/guards.ts";
import { INDEX_HTML_FILE } from "../src/constants/static-assets.ts";
import { loopbackHttpUrl } from "../src/network.ts";
import { assertOk, withArtifactServer } from "./artifact-server.ts";
import { filesUnder, isArtifactListFile, sha256Hex } from "./artifact-files.ts";
import { hasExternalResourceReference } from "./html-resources.ts";
import { splitLines } from "../src/text-lines.ts";
import { joinList } from "../src/text-list.ts";

const OUTPUT_ROOT = new URL("../dist/pages/", import.meta.url);
const ROOT_BASE = "/";
const PROJECT_BASE = PAGES_PROJECT_BASE;

async function readArtifactText(path: string): Promise<string> {
  return await Deno.readTextFile(new URL(path, OUTPUT_ROOT));
}

function manifestFiles(list: string): string[] {
  return splitLines(list).filter(hasContent).sort();
}

async function assertExactFileSet(): Promise<string[]> {
  const expected = manifestFiles(await readArtifactText(ARTIFACT_FILE.list));
  const actual = (await filesUnder(OUTPUT_ROOT)).sort();
  assert(
    JSON.stringify(actual) === JSON.stringify(expected),
    `dist/pages bevat afwijkende bestanden.\nVerwacht: ${
      joinList(expected)
    }\nWerkelijk: ${joinList(actual)}`,
  );
  return expected.filter((file) => !isArtifactListFile(file));
}

async function assertChecksums(): Promise<void> {
  const lines = manifestFiles(await readArtifactText(ARTIFACT_FILE.checksum));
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
    file.endsWith(INDEX_HTML_FILE) && !file.startsWith(PAGES_APP_PREFIX)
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
    ? `${target}${INDEX_HTML_FILE}`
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

function publicPageRoutes(): string[] {
  return PUBLIC_SITE_PAGES.map((page) => page.href).filter(hasContent);
}

function pagesAppRoute(file: string): string {
  return `${PAGES_APP_PREFIX}${file.slice(1)}`;
}

function appRoutes(): string[] {
  return [PAGES_APP_PREFIX, ...APP_BUNDLE_ROOT_FILES.map(pagesAppRoute)];
}

async function assertServedArtifact(): Promise<void> {
  await withArtifactServer(OUTPUT_ROOT, PROJECT_BASE, async (port) => {
    for (const base of [ROOT_BASE, PROJECT_BASE]) {
      const origin = loopbackHttpUrl(port, base);
      for (const path of ["", ...publicPageRoutes(), ...appRoutes()]) {
        await assertOk(`${origin}${path}`);
      }
    }
  });
}

async function checkPagesArtifact(): Promise<void> {
  const files = await assertExactFileSet();
  assert(hasContent(files), "Het Pages-artefact bevat geen bestanden.");
  await assertChecksums();
  await assertSiteHtml(files);
  await assertServedArtifact();
  const appIndex = await readArtifactText(`app/${INDEX_HTML_FILE}`);
  assert(isPresent(appIndex), "De app ontbreekt in het artefact.");
  console.log(
    `Pages-artefact passed root and ${PROJECT_BASE} checks (${files.length} files).`,
  );
}

await checkPagesArtifact();
