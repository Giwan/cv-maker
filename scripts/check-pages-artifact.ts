import {
  ARTIFACT_FILE,
  PAGES_APP_PREFIX,
  PAGES_PROJECT_BASE,
} from "../src/constants/artifacts.ts";
import { APP_BUNDLE_ROOT_FILES } from "../src/constants/app-bundle.ts";
import { assert, hasContent, isEmpty, isPresent } from "../src/guards.ts";
import { INDEX_HTML_FILE } from "../src/constants/static-assets.ts";
import { loopbackHttpUrl } from "../src/network.ts";
import { publicSitePageIds, publicSitePath } from "../src/public-site.ts";
import { SUPPORTED_LOCALES } from "../src/constants/locale.ts";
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
    `dist/pages contains different files.\nExpected: ${
      joinList(expected)
    }\nActual: ${joinList(actual)}`,
  );
  return expected.filter((file) => !isArtifactListFile(file));
}

async function assertChecksums(): Promise<void> {
  const lines = manifestFiles(await readArtifactText(ARTIFACT_FILE.checksum));
  for (const line of lines) {
    const [hash, , path] = line.split(" ");
    assert(
      hasContent(hash) && hasContent(path),
      `Invalid checksum line: ${line}`,
    );
    const bytes = await Deno.readFile(new URL(path, OUTPUT_ROOT));
    assert(
      Object.is(await sha256Hex(bytes), hash),
      `Checksum mismatch for ${path}.`,
    );
  }
}

function sitePages(files: string[]): string[] {
  return files.filter((file) =>
    file.endsWith(INDEX_HTML_FILE) && !file.startsWith(PAGES_APP_PREFIX)
  );
}

function expectedSitePages() {
  return SUPPORTED_LOCALES.flatMap((locale) =>
    publicSitePageIds().map((id) => {
      const path = publicSitePath(id, locale);
      return { file: `${path}${INDEX_HTML_FILE}`, locale };
    })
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
  const expected = expectedSitePages();
  assert(
    Object.is(
      JSON.stringify(sitePages(files).sort()),
      JSON.stringify(
        expected.map((page) => page.file).sort(),
      ),
    ),
    "The built site pages differ from the localisation registration.",
  );
  for (const page of expected) {
    const html = await readArtifactText(page.file);
    assert(!html.includes("<script"), `${page.file} contains JavaScript.`);
    assert(!html.includes("<form"), `${page.file} contains a form.`);
    assert(
      !hasExternalResourceReference(html),
      `${page.file} refers to an external resource.`,
    );
    assert(
      html.includes(`<html lang="${page.locale}"`),
      `${page.file} does not have language ${page.locale}.`,
    );
    for (const locale of SUPPORTED_LOCALES) {
      assert(
        html.includes(`<link rel="alternate" hreflang="${locale}"`),
        `${page.file} is missing hreflang ${locale}.`,
      );
    }
    assert(
      html.includes('<link rel="alternate" hreflang="x-default"'),
      `${page.file} is missing the default hreflang.`,
    );
    assert(
      html.includes('href="#content"'),
      `${page.file} has no skip link.`,
    );
    assert(
      html.includes('rel="stylesheet" href="'),
      `${page.file} is missing the stylesheet.`,
    );
    for (const href of internalHrefs(html)) {
      const target = targetFile(page.file, href);
      assert(
        known.has(target),
        `${page.file} refers to missing ${href}.`,
      );
    }
  }
}

function publicPageRoutes(): string[] {
  return expectedSitePages().map((page) =>
    page.file.slice(0, -INDEX_HTML_FILE.length)
  ).filter(hasContent);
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
  assert(hasContent(files), "The Pages artefact contains no files.");
  await assertChecksums();
  await assertSiteHtml(files);
  await assertServedArtifact();
  const appIndex = await readArtifactText(`app/${INDEX_HTML_FILE}`);
  assert(isPresent(appIndex), "The app is missing from the artefact.");
  console.log(
    `Pages artefact passed root and ${PROJECT_BASE} checks (${files.length} files).`,
  );
}

await checkPagesArtifact();
