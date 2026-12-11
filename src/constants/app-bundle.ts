import {
  INDEX_HTML_FILE,
  SERVICE_WORKER_FILE,
  WEB_MANIFEST_FILE,
} from "./static-assets.ts";

export const APP_BUNDLE_DIRECTORY = "dist/web";

export const APP_BUNDLE_INDEX = INDEX_HTML_FILE;

export const APP_ASSET_URL_PREFIX = "/assets/";

export const APP_IMMUTABLE_PREFIX = "assets/";

export const APP_BUNDLE_ROOT_FILES = [
  `/${INDEX_HTML_FILE}`,
  `/${WEB_MANIFEST_FILE}`,
  `/${SERVICE_WORKER_FILE}`,
] as const;

export const APP_BUNDLE_DIRECTORY_PREFIXES = [
  "/assets/",
  "/icons/",
] as const;
