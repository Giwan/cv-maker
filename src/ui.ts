const UI_DIR = new URL("./ui/", import.meta.url);

export async function readUiFile(name: string): Promise<string> {
  return await Deno.readTextFile(new URL(name, UI_DIR));
}
