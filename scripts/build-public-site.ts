import { assert, isEmpty } from "../src/guards.ts";
import type { PublicSitePageDefinition } from "../src/types/public-site.ts";

const SITE_ROOT = new URL("../site/", import.meta.url);
const OUTPUT_ROOT = new URL("../dist/site/", import.meta.url);
const FAVICON_SOURCE = new URL("../src/ui/favicon.svg", import.meta.url);

const PAGES: PublicSitePageDefinition[] = [
  {
    id: "home",
    title: "Een curriculum vitae maken zonder uw gegevens weg te geven",
    description:
      "CV-Maker maakt lokaal een pdf van een curriculum vitae, zonder account, centrale database of verborgen upload.",
    bodyFile: "home.html",
    href: "",
    label: "Home",
  },
  {
    id: "hoe-het-werkt",
    title: "Hoe het werkt",
    description:
      "Van tijdelijke wizard naar echte pdf: zo werken bewaren, importeren, controleren en exporteren in CV-Maker.",
    bodyFile: "hoe-het-werkt.html",
    href: "hoe-het-werkt/",
    label: "Hoe het werkt",
  },
  {
    id: "privacy-en-gegevens",
    title: "Privacy en gegevens",
    description:
      "Waar gegevens en foto's voor een curriculum vitae blijven, wat bewust opslaan betekent en welke grenzen eerlijk blijven bestaan.",
    bodyFile: "privacy-en-gegevens.html",
    href: "privacy-en-gegevens/",
    label: "Privacy",
  },
  {
    id: "download",
    title: "Download",
    description:
      "Webapp, desktopbuilds, checksums en platformstatus met eerlijke informatie over wat wel en niet is getest.",
    bodyFile: "download.html",
    href: "download/",
    label: "Download",
  },
  {
    id: "voor-organisaties",
    title: "Voor organisaties",
    description:
      "Wat CV-Maker wel en niet is voor bibliotheken, gemeenten, begeleiders en organisaties die zelf hosten.",
    bodyFile: "voor-organisaties.html",
    href: "voor-organisaties/",
    label: "Organisaties",
  },
  {
    id: "bronnen-en-bewijs",
    title: "Bronnen en bewijs",
    description:
      "Controleerbare privacyclaims, openstaande risico's, verificatiestatus en eerlijke bewijsgrenzen.",
    bodyFile: "bronnen-en-bewijs.html",
    href: "bronnen-en-bewijs/",
    label: "Bewijs",
  },
  {
    id: "faq-contact",
    title: "FAQ en contact",
    description:
      "Veelgestelde vragen over privacy, opslag, downloads, organisaties en het melden van problemen.",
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

async function copyStaticFiles(): Promise<void> {
  await Deno.copyFile(
    new URL("site.css", SITE_ROOT),
    new URL("site.css", OUTPUT_ROOT),
  );
  await Deno.copyFile(FAVICON_SOURCE, new URL("favicon.svg", OUTPUT_ROOT));
  for await (const entry of Deno.readDir(new URL("fonts/", SITE_ROOT))) {
    if (!entry.isFile) continue;
    await Deno.mkdir(new URL("fonts/", OUTPUT_ROOT), { recursive: true });
    await Deno.copyFile(
      new URL(`fonts/${entry.name}`, SITE_ROOT),
      new URL(`fonts/${entry.name}`, OUTPUT_ROOT),
    );
  }
}

async function buildPublicSite(): Promise<void> {
  await Deno.mkdir(OUTPUT_ROOT, { recursive: true });
  const template = await Deno.readTextFile(
    new URL("template.html", SITE_ROOT),
  );
  await copyStaticFiles();
  for (const page of PAGES) await writePage(template, page);
}

await buildPublicSite();
