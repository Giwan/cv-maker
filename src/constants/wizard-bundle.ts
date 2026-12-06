export const WIZARD_BUNDLE_DIRECTORY = "dist/web-probe";

export const WIZARD_BUNDLE_INDEX = "index.html";

export const WIZARD_ASSET_URL_PREFIX = "/assets/";

export const WIZARD_IMMUTABLE_PREFIX = "assets/";

export const WIZARD_BUNDLE_ROOT_FILES = [
  "/index.html",
  "/manifest.webmanifest",
  "/sw.js",
] as const;

export const WIZARD_BUNDLE_DIRECTORY_PREFIXES = [
  "/assets/",
  "/icons/",
] as const;
