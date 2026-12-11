import { APP_ENTRYPOINT } from "../src/constants/app.ts";
import { APP_BUNDLE_DIRECTORY } from "../src/constants/app-bundle.ts";
import {
  CLI_FLAG,
  DESKTOP_COMMAND,
  DESKTOP_PERMISSION_ARGS,
} from "../src/constants/command.ts";

export function desktopArgs(output?: string, flags: string[] = []): string[] {
  return [
    DESKTOP_COMMAND,
    CLI_FLAG.hmr,
    ...DESKTOP_PERMISSION_ARGS,
    "--allow-run=osascript,powershell.exe",
    CLI_FLAG.include,
    APP_BUNDLE_DIRECTORY,
    ...(output ? [CLI_FLAG.output, output] : []),
    ...flags,
    APP_ENTRYPOINT,
  ];
}
