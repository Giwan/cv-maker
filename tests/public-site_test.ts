import { assert, assertEquals, assertIncludes } from "./assert.ts";
import { hasExternalResourceReference } from "../scripts/html-resources.ts";
import {
  ARTIFACT_FILE,
  PAGES_APP_PREFIX,
  PAGES_PROJECT_BASE,
} from "../src/constants/artifacts.ts";
import { PUBLIC_SITE_PAGES } from "../src/constants/public-site.ts";

const EXPECTED_PAGE_FILES = [
  "home.html",
  "hoe-het-werkt.html",
  "privacy-en-gegevens.html",
  "download.html",
  "voor-organisaties.html",
  "bronnen-en-bewijs.html",
  "faq-contact.html",
];

const PAGE_FILES = PUBLIC_SITE_PAGES.map((page) => page.bodyFile);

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

Deno.test("public site template is a static Dutch page without scripts or forms", async () => {
  const template = await text("site/template.html");

  assertIncludes(template, 'lang="nl"');
  assertIncludes(template, 'href="#inhoud"');
  assertIncludes(template, "script-src 'none'");
  assertIncludes(template, 'name="referrer" content="no-referrer"');
  assert(!template.includes("<script"));
  assert(!template.includes("<form"));
  assert(!/https?:\/\//.test(template));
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
  for (const file of PAGE_FILES) {
    const page = await text(`site/pages/${file}`);
    assertEquals(unmarkedCvPresent(page), false, `ongemarkeerde cv in ${file}`);
  }
  assertEquals(unmarkedCvPresent(await text("site/template.html")), false);
});

Deno.test("public site pages cover the agreed information architecture", async () => {
  assertEquals(PAGE_FILES, EXPECTED_PAGE_FILES);
  for (const file of PAGE_FILES) {
    const page = await text(`site/pages/${file}`);
    assertIncludes(page, "<h1>");
    assert(!page.includes("<script"));
    assert(!page.includes("<form"));
    assert(!hasExternalResourceReference(page));
  }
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
  const privacy = flat(await text("site/pages/privacy-en-gegevens.html"));
  const download = flat(await text("site/pages/download.html"));
  const evidence = flat(await text("site/pages/bronnen-en-bewijs.html"));
  const organisations = flat(
    await text("site/pages/voor-organisaties.html"),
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

Deno.test("home example preview opens a local no-script lightbox", async () => {
  const home = await text("site/pages/home.html");
  const css = await text("site/site.css");

  assertIncludes(home, 'class="example-thumb"');
  assertIncludes(home, 'href="#cv-voorbeeld-lightbox"');
  assertIncludes(
    home,
    'src="%%PREFIX%%assets/voorbeeld-aletta-jacobs-cv-nl.jpeg"',
  );
  assertIncludes(home, "Fictief voorbeeld");
  assertIncludes(home, "In drie stappen");
  assertIncludes(home, "Geen account. Geen externe database.");
  assertIncludes(home, 'role="dialog"');
  assertIncludes(home, "Sluit");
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

  assertIncludes(
    css,
    "--font-size-display: clamp(2.125rem, 0.25rem + 4.5vw, 3.25rem);",
  );
  assertIncludes(css, "--font-size-body-medium: 0.875rem;");
  assertIncludes(css, "--font-size-label-large: 0.8125rem;");
  assert(
    !/font-size:\s*[^;]*px/i.test(css),
    "Gebruik rem- of em-fontgroottes via de typografietokens",
  );
});

Deno.test("public site layout uses shared scales and text-relative breakpoints", async () => {
  const css = await text("site/site.css");

  assertIncludes(css, "--space-4: 1rem;");
  assertIncludes(css, "--icon-size-md: 1.125rem;");
  assertIncludes(css, "--preview-column: 360px;");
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
});

Deno.test("the public information architecture has exactly the planned seven pages", () => {
  assertEquals(PAGE_FILES.length, 7);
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
