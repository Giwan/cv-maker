export const APP_BUNDLE_DIRECTORY = "dist/web";

export const APP_BUNDLE_INDEX = "index.html";

export const APP_ASSET_URL_PREFIX = "/assets/";

export const APP_IMMUTABLE_PREFIX = "assets/";

export const APP_BUNDLE_ROOT_FILES = [
  "/index.html",
  "/manifest.webmanifest",
  "/sw.js",
] as const;

export const APP_BUNDLE_DIRECTORY_PREFIXES = [
  "/assets/",
  "/icons/",
] as const;
