import {
  APP_BUNDLE_DIRECTORY,
  APP_BUNDLE_DIRECTORY_PREFIXES,
  APP_BUNDLE_ROOT_FILES,
  APP_IMMUTABLE_PREFIX,
} from "./constants/app-bundle.ts";

const APP_BUNDLE_DIR = new URL(
  `../${APP_BUNDLE_DIRECTORY}/`,
  import.meta.url,
);

export async function readAppAsset(name: string): Promise<string> {
  return await Deno.readTextFile(new URL(name, APP_BUNDLE_DIR));
}

export async function readAppAssetBytes(name: string): Promise<Uint8Array> {
  return await Deno.readFile(new URL(name, APP_BUNDLE_DIR));
}

export function isAppBundleAssetPath(pathname: string): boolean {
  return (APP_BUNDLE_ROOT_FILES as readonly string[]).includes(pathname) ||
    APP_BUNDLE_DIRECTORY_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isImmutableAppAsset(name: string): boolean {
  return name.startsWith(APP_IMMUTABLE_PREFIX);
}
