import { PUBLIC_SITE_PAGES } from "../src/constants/public-site.ts";
import { INDEX_HTML_FILE } from "../src/constants/static-assets.ts";
import { assert, isEmpty } from "../src/guards.ts";
import type { PublicSitePageDefinition } from "../src/types/public-site.ts";

const SITE_ROOT = new URL("../site/", import.meta.url);
const OUTPUT_ROOT = new URL("../dist/site/", import.meta.url);
const FAVICON_SOURCE = new URL("../src/ui/favicon.svg", import.meta.url);

function pageOutputDirectory(page: PublicSitePageDefinition): URL {
  return new URL(page.href, OUTPUT_ROOT);
}

function pagePrefix(page: PublicSitePageDefinition): string {
  return isEmpty(page.href) ? "" : "../";
}

function navigationFor(
  page: PublicSitePageDefinition,
  prefix: string,
): string {
  return PUBLIC_SITE_PAGES.map((candidate) => {
    const current = candidate === page ? ' aria-current="page"' : "";
    return `<a href="${prefix}${candidate.href}"${current}>${candidate.label}</a>`;
  }).join("\n      ");
}

function replaceTokens(
  source: string,
  tokens: Record<string, string>,
): string {
  let output = source;
  for (const [name, value] of Object.entries(tokens)) {
    output = output.replaceAll(`%%${name.toUpperCase()}%%`, value);
  }
  return output;
}

async function renderPage(
  template: string,
  page: PublicSitePageDefinition,
): Promise<string> {
  const rawBody = await Deno.readTextFile(
    new URL(`pages/${page.bodyFile}`, SITE_ROOT),
  );
  const prefix = pagePrefix(page);
  const body = replaceTokens(rawBody, { prefix }).trim();
  return replaceTokens(template, {
    title: page.title,
    description: page.description,
    prefix,
    navigation: navigationFor(page, prefix),
    body,
  });
}

async function writePage(
  template: string,
  page: PublicSitePageDefinition,
): Promise<void> {
  const directory = pageOutputDirectory(page);
  await Deno.mkdir(directory, { recursive: true });
  const html = await renderPage(template, page);
  assert(
    !html.includes("%%"),
    `Niet alle tokens zijn vervangen voor ${page.id}.`,
  );
  await Deno.writeTextFile(new URL(INDEX_HTML_FILE, directory), html);
}

async function copyDirectory(source: URL, target: URL): Promise<void> {
  await Deno.mkdir(target, { recursive: true });
  for await (const entry of Deno.readDir(source)) {
    if (!entry.isFile) continue;
    await Deno.copyFile(
      new URL(entry.name, source),
      new URL(entry.name, target),
    );
  }
}

async function copyStaticFiles(): Promise<void> {
  await Deno.copyFile(
    new URL("site.css", SITE_ROOT),
    new URL("site.css", OUTPUT_ROOT),
  );
  await Deno.copyFile(FAVICON_SOURCE, new URL("favicon.svg", OUTPUT_ROOT));
  await copyDirectory(
    new URL("fonts/", SITE_ROOT),
    new URL("fonts/", OUTPUT_ROOT),
  );
  await copyDirectory(
    new URL("assets/", SITE_ROOT),
    new URL("assets/", OUTPUT_ROOT),
  );
}

export async function buildPublicSite(): Promise<void> {
  await Deno.remove(OUTPUT_ROOT, { recursive: true }).catch(() => {});
  await Deno.mkdir(OUTPUT_ROOT, { recursive: true });
  const template = await Deno.readTextFile(
    new URL("template.html", SITE_ROOT),
  );
  await copyStaticFiles();
  for (const page of PUBLIC_SITE_PAGES) await writePage(template, page);
}

if (import.meta.main) await buildPublicSite();
