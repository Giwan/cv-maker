import {
  WIZARD_BUNDLE_DIRECTORY,
  WIZARD_IMMUTABLE_PREFIX,
} from "./constants/wizard-bundle.ts";

const WIZARD_BUNDLE_DIR = new URL(
  `../${WIZARD_BUNDLE_DIRECTORY}/`,
  import.meta.url,
);

export async function readWizardAsset(name: string): Promise<string> {
  return await Deno.readTextFile(new URL(name, WIZARD_BUNDLE_DIR));
}

export function isImmutableWizardAsset(name: string): boolean {
  return name.startsWith(WIZARD_IMMUTABLE_PREFIX);
}
