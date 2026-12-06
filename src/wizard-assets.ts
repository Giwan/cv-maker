import {
  WIZARD_BUNDLE_DIRECTORY,
  WIZARD_BUNDLE_DIRECTORY_PREFIXES,
  WIZARD_BUNDLE_ROOT_FILES,
  WIZARD_IMMUTABLE_PREFIX,
} from "./constants/wizard-bundle.ts";

const WIZARD_BUNDLE_DIR = new URL(
  `../${WIZARD_BUNDLE_DIRECTORY}/`,
  import.meta.url,
);

export async function readWizardAsset(name: string): Promise<string> {
  return await Deno.readTextFile(new URL(name, WIZARD_BUNDLE_DIR));
}

export async function readWizardAssetBytes(name: string): Promise<Uint8Array> {
  return await Deno.readFile(new URL(name, WIZARD_BUNDLE_DIR));
}

export function isWizardBundleAssetPath(pathname: string): boolean {
  return (WIZARD_BUNDLE_ROOT_FILES as readonly string[]).includes(pathname) ||
    WIZARD_BUNDLE_DIRECTORY_PREFIXES.some((prefix) =>
      pathname.startsWith(prefix)
    );
}

export function isImmutableWizardAsset(name: string): boolean {
  return name.startsWith(WIZARD_IMMUTABLE_PREFIX);
}
