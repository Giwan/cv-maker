import { WIZARD_BUNDLE_DIRECTORY } from "../src/constants/wizard-bundle.ts";

export function desktopArgs(output?: string, flags: string[] = []): string[] {
  return [
    "desktop",
    "--hmr",
    "--allow-read",
    "--allow-write",
    "--allow-env",
    "--include",
    "src/ui",
    "--include",
    WIZARD_BUNDLE_DIRECTORY,
    ...(output ? ["--output", output] : []),
    ...flags,
    "main.ts",
  ];
}
