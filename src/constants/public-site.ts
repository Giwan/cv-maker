import { BRITISH_ENGLISH_LOCALE, DUTCH_LOCALE } from "./locale.ts";

export const PUBLIC_SITE_ROUTES = {
  [BRITISH_ENGLISH_LOCALE]: {
    root: "",
    pages: {
      home: "",
      "how-it-works": "how-it-works/",
      "privacy-and-data": "privacy-and-data/",
      download: "download/",
      "for-organisations": "for-organisations/",
      "sources-and-evidence": "sources-and-evidence/",
      "faq-contact": "faq-and-contact/",
    },
  },
  [DUTCH_LOCALE]: {
    root: "nl/",
    pages: {
      home: "",
      "how-it-works": "hoe-het-werkt/",
      "privacy-and-data": "privacy-en-gegevens/",
      download: "download/",
      "for-organisations": "voor-organisaties/",
      "sources-and-evidence": "bronnen-en-bewijs/",
      "faq-contact": "faq-contact/",
    },
  },
} as const;
