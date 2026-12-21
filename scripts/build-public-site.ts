import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "../src/constants/locale.ts";
import { INDEX_HTML_FILE } from "../src/constants/static-assets.ts";
import { assert } from "../src/guards.ts";
import {
  publicSiteAppHref,
  publicSiteHref,
  publicSitePageIds,
  publicSitePath,
  publicSiteRootPrefix,
} from "../src/public-site.ts";
import { localeName } from "../src/locales.ts";
import { siteStringsFor } from "../src/public-site-locales.ts";
import type { Locale } from "../src/types/locale.ts";
import { escapeHtml } from "./html-escape.ts";
import type {
  PublicSitePageDefinition,
  PublicSitePageId,
} from "../src/types/public-site.ts";

const SITE_ROOT = new URL("../site/", import.meta.url);
const OUTPUT_ROOT = new URL("../dist/site/", import.meta.url);
const FAVICON_SOURCE = new URL("../src/ui/favicon.svg", import.meta.url);

function pageOutputDirectory(page: PublicSitePageDefinition): URL {
  return new URL(page.path, OUTPUT_ROOT);
}

function pageBodyFile(id: PublicSitePageId, locale: Locale): string {
  return `pages/${locale}/${id}.html`;
}

function pageDefinition(
  id: PublicSitePageId,
  locale: Locale,
): PublicSitePageDefinition {
  const copy = siteStringsFor(locale).pages[id];
  return {
    ...copy,
    id,
    locale,
    path: publicSitePath(id, locale),
    bodyFile: pageBodyFile(id, locale),
  };
}

function pageDefinitions(locale: Locale): PublicSitePageDefinition[] {
  return publicSitePageIds().map((id) => pageDefinition(id, locale));
}

function navigationLink(
  page: PublicSitePageDefinition,
  candidate: PublicSitePageDefinition,
): string {
  const current = candidate === page ? ' aria-current="page"' : "";
  const href = publicSiteHref(page.path, candidate.path);
  return `<a href="${escapeHtml(href)}"${current}>${
    escapeHtml(candidate.label)
  }</a>`;
}

function navigationFor(
  page: PublicSitePageDefinition,
  pages: PublicSitePageDefinition[],
): string {
  return pages.map((candidate) => navigationLink(page, candidate))
    .join("\n        ");
}

function languageNavigationLink(
  page: PublicSitePageDefinition,
  locale: Locale,
): string {
  const target = publicSitePath(page.id, locale);
  const href = publicSiteHref(page.path, target);
  const current = locale === page.locale ? ' aria-current="true"' : "";
  return `<a href="${
    escapeHtml(href)
  }" hreflang="${locale}" lang="${locale}"${current}>${
    escapeHtml(localeName(locale))
  }</a>`;
}

function languageNavigationFor(page: PublicSitePageDefinition): string {
  return SUPPORTED_LOCALES.map((locale) => languageNavigationLink(page, locale))
    .join("\n        ");
}

function alternateLink(page: PublicSitePageDefinition, locale: Locale): string {
  const target = publicSitePath(page.id, locale);
  const href = publicSiteHref(page.path, target);
  return `<link rel="alternate" hreflang="${locale}" href="${
    escapeHtml(href)
  }">`;
}

function defaultAlternateLink(page: PublicSitePageDefinition): string {
  const target = publicSitePath(page.id, DEFAULT_LOCALE);
  const href = publicSiteHref(page.path, target);
  return `<link rel="alternate" hreflang="x-default" href="${
    escapeHtml(href)
  }">`;
}

function alternateLinksFor(page: PublicSitePageDefinition): string {
  return [
    ...SUPPORTED_LOCALES.map((locale) => alternateLink(page, locale)),
    defaultAlternateLink(page),
  ].join("\n    ");
}

function replaceTokens(
  source: string,
  tokens: Record<string, string>,
): string {
  let output = source;
  for (const [name, value] of Object.entries(tokens)) {
    output = output.replaceAll(`%%${name}%%`, value);
  }
  return output;
}

function bodyTokens(
  page: PublicSitePageDefinition,
  prefix: string,
): Record<string, string> {
  return {
    PREFIX: prefix,
    APP_LINK: escapeHtml(publicSiteAppHref(page.path, page.locale)),
    PRIVACY_HREF: escapeHtml(publicSiteHref(
      page.path,
      publicSitePath("privacy-and-data", page.locale),
    )),
  };
}

function templateTokens(
  page: PublicSitePageDefinition,
  pages: PublicSitePageDefinition[],
  prefix: string,
  body: string,
): Record<string, string> {
  const strings = siteStringsFor(page.locale);
  return {
    LANG: page.locale,
    TITLE: escapeHtml(page.title),
    DESCRIPTION: escapeHtml(page.description),
    PREFIX: prefix,
    ALTERNATE_LINKS: alternateLinksFor(page),
    SKIP_LINK: escapeHtml(strings.chrome.skipLink),
    PRIMARY_NAVIGATION_LABEL: escapeHtml(strings.chrome.primaryNavigationLabel),
    LANGUAGE_NAVIGATION_LABEL: escapeHtml(
      strings.chrome.languageNavigationLabel,
    ),
    HOME_HREF: escapeHtml(publicSiteHref(
      page.path,
      publicSitePath("home", page.locale),
    )),
    NAVIGATION: navigationFor(page, pages),
    LANGUAGE_NAVIGATION: languageNavigationFor(page),
    BODY: body,
    FOOTER_PRIVACY_HTML: strings.chrome.footerPrivacy,
    FOOTER_STATUS: escapeHtml(strings.chrome.footerStatus),
  };
}

async function renderPage(
  template: string,
  page: PublicSitePageDefinition,
  pages: PublicSitePageDefinition[],
): Promise<string> {
  const rawBody = await Deno.readTextFile(new URL(page.bodyFile, SITE_ROOT));
  const prefix = publicSiteRootPrefix(page.path);
  const body = replaceTokens(rawBody, bodyTokens(page, prefix)).trim();
  return replaceTokens(template, templateTokens(page, pages, prefix, body));
}

async function writePage(
  template: string,
  page: PublicSitePageDefinition,
  pages: PublicSitePageDefinition[],
): Promise<void> {
  const directory = pageOutputDirectory(page);
  await Deno.mkdir(directory, { recursive: true });
  const html = await renderPage(template, page, pages);
  assert(
    !html.includes("%%"),
    `Not all tokens were replaced for ${page.id}.`,
  );
  await Deno.writeTextFile(new URL(INDEX_HTML_FILE, directory), html);
}

async function writeLocale(
  template: string,
  locale: Locale,
): Promise<void> {
  const pages = pageDefinitions(locale);
  for (const page of pages) await writePage(template, page, pages);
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
    new URL("design-tokens.css", SITE_ROOT),
    new URL("design-tokens.css", OUTPUT_ROOT),
  );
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

async function writePages(template: string): Promise<void> {
  for (const locale of SUPPORTED_LOCALES) await writeLocale(template, locale);
}

export async function buildPublicSite(): Promise<void> {
  await Deno.remove(OUTPUT_ROOT, { recursive: true }).catch(() => {});
  await Deno.mkdir(OUTPUT_ROOT, { recursive: true });
  const template = await Deno.readTextFile(
    new URL("template.html", SITE_ROOT),
  );
  await copyStaticFiles();
  await writePages(template);
}

if (import.meta.main) await buildPublicSite();
