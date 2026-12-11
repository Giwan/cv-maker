export const APP_NAME = "CV-Maker";

export const APP_IDENTIFIER = "com.simplecv.cv-maker";

export const APP_BUNDLE_FILE = `${APP_NAME}.app`;

export const APP_ENTRYPOINT = "main.ts";

export const TESTED_DENO_VERSION = "2.9.8";

export const DESKTOP_BACKEND = {
  cacheDirectory: "laufey",
  kind: "webview",
  appFile: "laufey_webview.app",
  binaryFile: "laufey_webview",
  developmentDirectory: ".laufey-dev",
} as const;

export const MAC_APP_BUNDLE = {
  contents: "Contents",
  executables: "MacOS",
  infoPlist: "Info.plist",
} as const;
