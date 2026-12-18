import type { DEFAULT_LOCALE } from "../constants/locale.ts";
import type { PUBLIC_SITE_ROUTES } from "../constants/public-site.ts";
import type { Locale } from "./locale.ts";

export type PublicSitePageId =
  keyof (typeof PUBLIC_SITE_ROUTES)[typeof DEFAULT_LOCALE]["pages"];

export interface PublicSitePageCopy {
  title: string;
  description: string;
  label: string;
}

export interface PublicSiteChromeCopy {
  skipLink: string;
  primaryNavigationLabel: string;
  languageNavigationLabel: string;
  footerPrivacy: string;
  footerStatus: string;
}

export interface PublicSiteStrings {
  chrome: PublicSiteChromeCopy;
  pages: Record<PublicSitePageId, PublicSitePageCopy>;
}

export interface PublicSitePageDefinition {
  id: PublicSitePageId;
  locale: Locale;
  path: string;
  bodyFile: string;
  title: string;
  description: string;
  label: string;
}
