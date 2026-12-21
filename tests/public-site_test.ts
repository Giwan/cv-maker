import { assert, assertEquals, assertIncludes } from "./assert.ts";
import { escapeHtml } from "../scripts/html-escape.ts";
import { hasExternalResourceReference } from "../scripts/html-resources.ts";
import {
  ARTIFACT_FILE,
  PAGES_APP_PREFIX,
  PAGES_PROJECT_BASE,
} from "../src/constants/artifacts.ts";
import { SUPPORTED_LOCALES } from "../src/constants/locale.ts";
import { hasContent } from "../src/guards.ts";
import {
  publicSiteHomeHrefFromApp,
  publicSiteHref,
  publicSiteLaunchPath,
  publicSitePageIds,
  publicSitePath,
  publicSitePrivacyHrefFromApp,
} from "../src/public-site.ts";
import { siteStringsFor } from "../src/public-site-locales.ts";

const EXPECTED_PAGE_IDS = [
  "home",
  "how-it-works",
  "privacy-and-data",
  "download",
  "for-organisations",
  "sources-and-evidence",
  "faq-contact",
];

function pageFile(locale: string, id: string): string {
  return `site/pages/${locale}/${id}.html`;
}

function pageFiles(): string[] {
  return SUPPORTED_LOCALES.flatMap((locale) =>
    publicSitePageIds().map((id) => pageFile(locale, id))
  );
}

async function text(path: string): Promise<string> {
  return await Deno.readTextFile(path);
}

function cssBlock(css: string, start: string): string {
  const startIndex = css.indexOf(start);
  assert(startIndex >= 0, `CSS-blok niet gevonden: ${start}`);
  const endIndex = css.indexOf("\n}\n", startIndex);
  assert(endIndex > startIndex, `CSS-blok niet afgesloten: ${start}`);
  return css.slice(startIndex, endIndex);
}

Deno.test("public site template is a static localised page without scripts or forms", async () => {
  const template = await text("site/template.html");

  assertIncludes(template, 'lang="%%LANG%%"');
  assertIncludes(template, "%%ALTERNATE_LINKS%%");
  assertIncludes(template, "%%LANGUAGE_NAVIGATION%%");
  assertIncludes(template, 'href="#content"');
  assertIncludes(
    template,
    'rel="stylesheet" href="%%PREFIX%%design-tokens.css"',
  );
  assertIncludes(template, 'rel="stylesheet" href="%%PREFIX%%site.css"');
  assert(
    template.indexOf("design-tokens.css") < template.indexOf("site.css"),
    "De gedeelde spacing-tokens moeten voor site.css laden",
  );
  assertIncludes(template, "script-src 'none'");
  assertIncludes(template, 'name="referrer" content="no-referrer"');
  assert(!template.includes("<script"));
  assert(!template.includes("<form"));
  assert(!/https?:\/\//.test(template));
});

Deno.test("public site HTML escaping covers text and attribute characters", () => {
  assertEquals(
    escapeHtml(`A&B <strong>"it's"</strong>`),
    "A&amp;B &lt;strong&gt;&quot;it&#39;s&quot;&lt;/strong&gt;",
  );
});

function unmarkedCvPresent(html: string): boolean {
  const withoutMarkedAbbreviations = html.replace(
    /<abbr title="curriculum vitae">CV<\/abbr>/g,
    "",
  );
  const withoutCode = withoutMarkedAbbreviations.replace(
    /<code>.*?<\/code>/gs,
    "",
  );
  const visibleText = withoutCode.replace(/<[^>]+>/g, " ");
  return /\bcv\b(?!-maker\b)(?!-data\.json)/i.test(visibleText);
}

Deno.test("public site pages mark every visible cv abbreviation", async () => {
  for (const file of pageFiles()) {
    const page = await text(file);
    assertEquals(unmarkedCvPresent(page), false, `ongemarkeerde cv in ${file}`);
  }
  for (const locale of SUPPORTED_LOCALES) {
    const dictionary = await text(`src/locales/site-${locale}.ts`);
    assertEquals(
      unmarkedCvPresent(dictionary),
      false,
      `ongemarkeerde cv in site-${locale}.ts`,
    );
  }
  assertEquals(unmarkedCvPresent(await text("site/template.html")), false);
});

Deno.test("public site pages cover the agreed information architecture", async () => {
  assertEquals(publicSitePageIds(), EXPECTED_PAGE_IDS);
  for (const file of pageFiles()) {
    const page = await text(file);
    assertIncludes(page, "<h1>");
    assert(!page.includes("<script"));
    assert(!page.includes("<form"));
    assert(!hasExternalResourceReference(page));
  }
});

Deno.test("public site locale dictionaries cover every page and chrome string", () => {
  const expected = [...publicSitePageIds()].sort();
  for (const locale of SUPPORTED_LOCALES) {
    const strings = siteStringsFor(locale);
    assertEquals(Object.keys(strings.pages).sort(), expected);
    for (const id of publicSitePageIds()) {
      const copy = strings.pages[id];
      assert(hasContent(copy.title), `${locale} ${id} mist een titel`);
      assert(
        hasContent(copy.description),
        `${locale} ${id} mist een beschrijving`,
      );
      assert(hasContent(copy.label), `${locale} ${id} mist een menulabel`);
    }
    assert(hasContent(strings.chrome.skipLink));
    assert(hasContent(strings.chrome.primaryNavigationLabel));
    assert(hasContent(strings.chrome.languageNavigationLabel));
    assert(hasContent(strings.chrome.footerPrivacy));
    assert(hasContent(strings.chrome.footerStatus));
  }
});

Deno.test("public site routes keep English at the root and Dutch in its subtree", () => {
  assertEquals(publicSitePath("home", "nl-NL"), "nl/");
  assertEquals(publicSitePath("home", "en-GB"), "");
  assertEquals(
    publicSitePath("privacy-and-data", "nl-NL"),
    "nl/privacy-en-gegevens/",
  );
  assertEquals(
    publicSitePath("privacy-and-data", "en-GB"),
    "privacy-and-data/",
  );
});

Deno.test("public site hrefs stay relative across locale roots", () => {
  assertEquals(publicSiteHref("", "nl/"), "nl/");
  assertEquals(
    publicSiteHref("nl/hoe-het-werkt/", "privacy-and-data/"),
    "../../privacy-and-data/",
  );
  assertEquals(publicSiteHref("nl/", ""), "../");
  assertEquals(publicSiteHref("", ""), "./");
});

Deno.test("public site launch and return links carry the active locale", () => {
  assertEquals(publicSiteLaunchPath("en-GB"), "app/?lang=en-GB");
  assertEquals(publicSiteHomeHrefFromApp("nl-NL"), "../nl/");
  assertEquals(publicSiteHomeHrefFromApp("en-GB"), "../");
  assertEquals(
    publicSitePrivacyHrefFromApp("en-GB"),
    "../privacy-and-data/",
  );
});

Deno.test("external resource detection allows outbound links but rejects external assets", () => {
  assertEquals(
    hasExternalResourceReference('<a href="https://example.com">bron</a>'),
    false,
  );
  assertEquals(
    hasExternalResourceReference('<img src="https://example.com/a.png">'),
    true,
  );
  assertEquals(
    hasExternalResourceReference(
      '<source srcset="/local.png 1x, https://example.com/a.png 2x">',
    ),
    true,
  );
});

Deno.test("public site copy states privacy and release boundaries explicitly", async () => {
  const flat = (html: string) => html.replace(/\s+/g, " ");
  const privacy = flat(await text(pageFile("nl-NL", "privacy-and-data")));
  const download = flat(await text(pageFile("nl-NL", "download")));
  const evidence = flat(await text(pageFile("nl-NL", "sources-and-evidence")));
  const organisations = flat(
    await text(pageFile("nl-NL", "for-organisations")),
  );

  assertIncludes(privacy, "Tijdelijk is de standaard");
  assertIncludes(privacy, "Downloads blijven bestaan");
  assertIncludes(privacy, "extra gegevens");
  assertIncludes(download, "checksum");
  assertIncludes(download, "Gatekeeper of Windows SmartScreen");
  assertIncludes(evidence, "Wat open source code niet oplost");
  assertIncludes(evidence, "Openstaande controles");
  assertIncludes(evidence, "Soorten bewijs");
  assertIncludes(organisations, "Geen portaal, accounts, rollen of SSO");
});

Deno.test("English public site copy states the same boundaries explicitly", async () => {
  const flat = (html: string) => html.replace(/\s+/g, " ");
  const privacy = flat(await text(pageFile("en-GB", "privacy-and-data")));
  const download = flat(await text(pageFile("en-GB", "download")));
  const evidence = flat(await text(pageFile("en-GB", "sources-and-evidence")));
  const organisations = flat(
    await text(pageFile("en-GB", "for-organisations")),
  );

  assertIncludes(privacy, "Temporary is the default");
  assertIncludes(privacy, "Downloads remain");
  assertIncludes(privacy, "extra details");
  assertIncludes(download, "checksum");
  assertIncludes(download, "Gatekeeper or Windows SmartScreen");
  assertIncludes(evidence, "What open-source code does not solve");
  assertIncludes(evidence, "Outstanding checks");
  assertIncludes(evidence, "Types of evidence");
  assertIncludes(organisations, "No portal, accounts, roles or SSO");
});

Deno.test("home example preview opens a local no-script lightbox", async () => {
  const dutch = await text(pageFile("nl-NL", "home"));
  const english = await text(pageFile("en-GB", "home"));
  const css = await text("site/site.css");

  for (const home of [dutch, english]) {
    assertIncludes(home, 'class="example-thumb"');
    assertIncludes(home, 'href="#cv-voorbeeld-lightbox"');
    assertIncludes(
      home,
      'src="%%PREFIX%%assets/voorbeeld-aletta-jacobs-cv-nl.jpeg"',
    );
    assertIncludes(home, 'role="dialog"');
  }
  assertIncludes(dutch, "Fictief voorbeeld");
  assertIncludes(dutch, "In drie stappen");
  assertIncludes(dutch, "Geen account. Geen externe database.");
  assertIncludes(dutch, "Sluit");
  assertIncludes(english, "Fictional Dutch example");
  assertIncludes(english, "In three steps");
  assertIncludes(english, "No account. No external database.");
  assertIncludes(english, "Close");
  assertIncludes(css, "--panel-trace");
  assertIncludes(css, "decimal-leading-zero");
  assertIncludes(css, ".lightbox:target");
  assertIncludes(css, "@media (max-width: 35em)");
});

Deno.test("public site buttons own their interactive foreground inside panels", async () => {
  const css = await text("site/site.css");

  assertIncludes(css, "--button-surface-hover");
  assertIncludes(css, "--button-label");
  assertIncludes(css, ".button:is(:hover, :focus-visible, :active)");
  assertIncludes(css, "color: var(--button-label);");
  assertIncludes(css, ".panel a:not(.button) {");
  assertIncludes(css, ".panel a:not(.button):hover {");
});

Deno.test("public site typography uses scalable role tokens", async () => {
  const css = await text("site/site.css");
  const tokens = await text("site/design-tokens.css");

  assertIncludes(
    tokens,
    "--font-size-display: clamp(2.125rem, 0.25rem + 4.5vw, 3.25rem);",
  );
  assertIncludes(tokens, "--font-size-body-medium: 0.875rem;");
  assertIncludes(tokens, "--font-size-label-large: 0.8125rem;");
  assert(
    !/font-size:\s*[^;]*px/i.test(css),
    "Gebruik rem- of em-fontgroottes via de typografietokens",
  );
});

Deno.test("public site layout uses shared scales and text-relative breakpoints", async () => {
  const css = await text("site/site.css");
  const tokens = await text("site/design-tokens.css");

  assertIncludes(tokens, "--space-4: 1rem;");
  assertIncludes(css, "--icon-size-md: 1.125rem;");
  assertIncludes(css, "--preview-column: 22.5rem;");
  assertIncludes(css, "minmax(0, var(--preview-column))");
  assert(
    !/@media[^{]*\dpx/i.test(css),
    "Gebruik em-breakpoints zodat tekstschaling meebeweegt",
  );
});

Deno.test("public site reduced motion disables only spatial transitions", async () => {
  const css = await text("site/site.css");
  const block = cssBlock(css, "@media (prefers-reduced-motion: reduce)");

  assertIncludes(block, ".detail summary .icon");
  assert(!block.includes(".site-nav a"));
  assert(!block.includes(".button"));
  assert(!block.includes(".step-list"));
});

Deno.test("pages tasks build and validate the combined site and app artifact", async () => {
  const tasks = await text("deno.json");
  const composer = await text("scripts/build-pages-artifact.ts");
  const checker = await text("scripts/check-pages-artifact.ts");

  assertIncludes(tasks, '"site:build"');
  assertIncludes(tasks, '"pages:build"');
  assertIncludes(tasks, '"pages:check"');
  assertEquals(ARTIFACT_FILE.checksum, "SHA256SUMS.txt");
  assertEquals(PAGES_APP_PREFIX, "app/");
  assertEquals(PAGES_PROJECT_BASE, "/cv-maker/");
  assertIncludes(composer, "ARTIFACT_FILE.checksum");
  assertIncludes(composer, "PAGES_APP_PREFIX");
  assertIncludes(checker, "PAGES_PROJECT_BASE");
  assertIncludes(checker, "assertChecksums()");
  assertIncludes(checker, "assertSiteHtml(files)");
  assertIncludes(checker, "hasExternalResourceReference");
  assertIncludes(checker, "hreflang");
});

Deno.test("the public information architecture has exactly the planned seven pages", () => {
  assertEquals(publicSitePageIds().length, 7);
});

Deno.test("pages artifact builder cleans the combined artifact before copying", async () => {
  const source = await Deno.readTextFile("scripts/build-pages-artifact.ts");

  assertIncludes(source, "Deno.remove(OUTPUT_ROOT, { recursive: true })");
  const builder = source.slice(
    source.indexOf("async function buildPagesArtifact"),
  );
  assert(
    builder.indexOf("Deno.remove(OUTPUT_ROOT") < builder.indexOf("copyTree("),
  );
});
