import { APP_SCRIPT } from "./constants/app.ts";

const UI_DIR = new URL("./ui/", import.meta.url);
const FIELDS_DIR = new URL("./ui/fields/", import.meta.url);
const APP_DIR = new URL("./ui/app/", import.meta.url);

export async function readUiFile(name: string): Promise<string> {
  return await Deno.readTextFile(new URL(name, UI_DIR));
}

async function readScripts(dir: URL): Promise<Map<string, string>> {
  const names: string[] = [];
  for await (const entry of Deno.readDir(dir)) {
    if (entry.isFile && entry.name.endsWith(".js")) names.push(entry.name);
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

export async function readAppScripts(): Promise<string> {
  const scripts = await readScripts(APP_DIR);
  const core = scripts.get(APP_SCRIPT.core);
  const boot = scripts.get(APP_SCRIPT.boot);
  if (core === undefined || boot === undefined) {
    throw new Error("src/ui/app/ mist core.js of boot.js");
  }
  const middle = [...scripts.entries()]
    .filter(([name]) => name !== APP_SCRIPT.core && name !== APP_SCRIPT.boot)
    .map(([, source]) => source);
  return [core, ...middle, boot].join("\n");
}
