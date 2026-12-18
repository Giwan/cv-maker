import { PAGES_APP_PREFIX } from "./constants/artifacts.ts";
import { DEFAULT_LOCALE, LOCALE_LAUNCH_PARAM } from "./constants/locale.ts";
import { PUBLIC_SITE_ROUTES } from "./constants/public-site.ts";
import { hasContent, isEmpty } from "./guards.ts";
import type { Locale } from "./types/locale.ts";
import type { PublicSitePageId } from "./types/public-site.ts";

export function publicSitePageIds(): PublicSitePageId[] {
  return Object.keys(
    PUBLIC_SITE_ROUTES[DEFAULT_LOCALE].pages,
  ) as PublicSitePageId[];
}

export function publicSitePath(
  page: PublicSitePageId,
  locale: Locale,
): string {
  const routes = PUBLIC_SITE_ROUTES[locale];
  return `${routes.root}${routes.pages[page]}`;
}

export function publicSiteRootPrefix(path: string): string {
  const depth = path.split("/").filter(hasContent).length;
  return "../".repeat(depth);
}

export function publicSiteHref(fromPath: string, toPath: string): string {
  const href = `${publicSiteRootPrefix(fromPath)}${toPath}`;
  return isEmpty(href) ? "./" : href;
}

export function publicSiteLaunchPath(locale: Locale): string {
  const language = encodeURIComponent(locale);
  return `${PAGES_APP_PREFIX}?${LOCALE_LAUNCH_PARAM}=${language}`;
}

export function publicSiteAppHref(fromPath: string, locale: Locale): string {
  return `${publicSiteRootPrefix(fromPath)}${publicSiteLaunchPath(locale)}`;
}

export function publicSiteHrefFromApp(
  page: PublicSitePageId,
  locale: Locale,
): string {
  return `../${publicSitePath(page, locale)}`;
}

export function publicSiteHomeHrefFromApp(locale: Locale): string {
  return publicSiteHrefFromApp("home", locale);
}

export function publicSitePrivacyHrefFromApp(locale: Locale): string {
  return publicSiteHrefFromApp("privacy-and-data", locale);
}
