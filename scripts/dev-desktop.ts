import { isMacOs } from "../src/platform.ts";
import { inheritedProcessIo } from "../src/process-io.ts";
import { desktopArgs } from "./desktop-launch.ts";
import { prepareLaufeyDevDir, projectRoot } from "./laufey-dev-backend.ts";

async function developmentEnvironment(): Promise<Record<string, string>> {
  if (!isMacOs()) return {};
  return { LAUFEY_DEV_DIR: await prepareLaufeyDevDir() };
}

const child = new Deno.Command(Deno.execPath(), {
  args: desktopArgs(),
  cwd: projectRoot(),
  env: await developmentEnvironment(),
  ...inheritedProcessIo(),
}).spawn();

const status = await child.status;
Deno.exit(status.code);
