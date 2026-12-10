import { assert, isEmpty } from "../src/guards.ts";
import type { PublicSitePageDefinition } from "../src/types/public-site.ts";

const SITE_ROOT = new URL("../site/", import.meta.url);
const OUTPUT_ROOT = new URL("../dist/site/", import.meta.url);
const FAVICON_SOURCE = new URL("../src/ui/favicon.svg", import.meta.url);

const PAGES: PublicSitePageDefinition[] = [
  {
    id: "home",
    title: "Makkelijk een curriculum vitae maken met PDF-opslag",
    description:
      "Een app voor je curriculum vitae op je eigen apparaat. Geen account, geen database, geen upload.",
    bodyFile: "home.html",
    href: "",
    label: "Home",
  },
  {
    id: "hoe-het-werkt",
    title: "Hoe het werkt",
    description: "Van antwoorden naar PDF: in korte stappen.",
    bodyFile: "hoe-het-werkt.html",
    href: "hoe-het-werkt/",
    label: "Hoe het werkt",
  },
  {
    id: "privacy-en-gegevens",
    title: "Privacy en gegevens",
    description: "Wat op je eigen apparaat blijft en waar de grenzen liggen.",
    bodyFile: "privacy-en-gegevens.html",
    href: "privacy-en-gegevens/",
    label: "Privacy",
  },
  {
    id: "download",
    title: "Download",
    description:
      "De app werkt direct in je browser, zonder installatie. Desktop volgt na tests op echte computers.",
    bodyFile: "download.html",
    href: "download/",
    label: "Download",
  },
  {
    id: "voor-organisaties",
    title: "Voor organisaties",
    description: "Voor bibliotheken en gemeenten: wat er is, wat niet.",
    bodyFile: "voor-organisaties.html",
    href: "voor-organisaties/",
    label: "Organisaties",
  },
  {
    id: "bronnen-en-bewijs",
    title: "Bronnen en bewijs",
    description: "Bewijs, status en open risico's. Kort en eerlijk.",
    bodyFile: "bronnen-en-bewijs.html",
    href: "bronnen-en-bewijs/",
    label: "Bewijs",
  },
  {
    id: "faq-contact",
    title: "FAQ en contact",
    description: "Privacy, opslag, downloads en hoe je een probleem meldt.",
    bodyFile: "faq-contact.html",
    href: "faq-contact/",
    label: "FAQ",
  },
];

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
  return PAGES.map((candidate) => {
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
  await Deno.writeTextFile(new URL("index.html", directory), html);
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
  for (const page of PAGES) await writePage(template, page);
}

if (import.meta.main) await buildPublicSite();
