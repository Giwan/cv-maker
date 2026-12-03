import { APP_SCRIPT } from "./constants/app.ts";
import { isPresent } from "./guards.ts";

const UI_DIR = new URL("./ui/", import.meta.url);
const FIELDS_DIR = new URL("./ui/fields/", import.meta.url);
const APP_DIR = new URL("./ui/app/", import.meta.url);

function isJavaScriptFile(name: string): boolean {
  return name.endsWith(".js");
}

export async function readUiFile(name: string): Promise<string> {
  return await Deno.readTextFile(new URL(name, UI_DIR));
}

async function readScripts(dir: URL): Promise<Map<string, string>> {
  const names: string[] = [];
  for await (const entry of Deno.readDir(dir)) {
    if (entry.isFile && isJavaScriptFile(entry.name)) names.push(entry.name);
  }
  names.sort();
  const entries = await Promise.all(
    names.map(async (name) =>
      [name, await Deno.readTextFile(new URL(name, dir))] as const
    ),
  );
  return new Map(entries);
}

export async function readFieldScripts(): Promise<string> {
  const scripts = await readScripts(FIELDS_DIR);
  return [...scripts.values()].join("\n");
}

const APP_SHELL_SCRIPTS: string[] = [
  APP_SCRIPT.saveCoordinator,
  APP_SCRIPT.core,
  APP_SCRIPT.boot,
];

function isScreenScript(name: string): boolean {
  return !APP_SHELL_SCRIPTS.includes(name);
}

export async function readAppScripts(): Promise<string> {
  const scripts = await readScripts(APP_DIR);
  const saveCoordinator = scripts.get(APP_SCRIPT.saveCoordinator);
  const core = scripts.get(APP_SCRIPT.core);
  const boot = scripts.get(APP_SCRIPT.boot);
  if (!isPresent(saveCoordinator) || !isPresent(core) || !isPresent(boot)) {
    throw new Error("src/ui/app/ mist save-coordinator.js, core.js of boot.js");
  }
  const middle = [...scripts.entries()]
    .filter(([name]) => isScreenScript(name))
    .map(([, source]) => source);
  return [saveCoordinator, core, ...middle, boot].join("\n");
}
