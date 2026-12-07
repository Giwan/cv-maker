import { APP_BUNDLE_DIRECTORY } from "../src/constants/app-bundle.ts";

export function desktopArgs(output?: string, flags: string[] = []): string[] {
  return [
    "desktop",
    "--hmr",
    "--allow-read",
    "--allow-write",
    "--allow-env",
    "--allow-run=osascript,powershell.exe",
    "--include",
    APP_BUNDLE_DIRECTORY,
    ...(output ? ["--output", output] : []),
    ...flags,
    "main.ts",
  ];
}
