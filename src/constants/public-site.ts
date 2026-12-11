import type { PublicSitePageDefinition } from "../types/public-site.ts";

export const PUBLIC_SITE_HOME_HREF = "../";

export const PUBLIC_SITE_PRIVACY_HREF = "privacy-en-gegevens/";

export const PUBLIC_SITE_PAGES: PublicSitePageDefinition[] = [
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
    href: PUBLIC_SITE_PRIVACY_HREF,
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
