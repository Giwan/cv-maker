import { dirOf } from "./paths.ts";

export async function ensureDir(path: string): Promise<void> {
  try {
    await Deno.mkdir(path, { recursive: true });
  } catch (error) {
    if (!(error instanceof Deno.errors.AlreadyExists)) throw error;
  }
}

export async function readJson<T>(path: string): Promise<T | null> {
  try {
    const text = await Deno.readTextFile(path);
    return JSON.parse(text) as T;
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return null;
    throw error;
  }
}

/**
 * Schrijft eerst naar een tijdelijk bestand en hernoemt daarna. Een crash
 * halverwege laat het oude bestand intact.
 */
export async function writeJsonAtomic(
  path: string,
  value: unknown,
): Promise<void> {
  await ensureDir(dirOf(path));
  const temp = `${path}.tmp`;
  await Deno.writeTextFile(temp, JSON.stringify(value, null, 2));
  await Deno.rename(temp, path);
}

export async function removeFile(path: string): Promise<void> {
  try {
    await Deno.remove(path);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
}

export async function readBytes(path: string): Promise<Uint8Array | null> {
  try {
    return await Deno.readFile(path);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return null;
    throw error;
  }
}

export async function writeBytes(
  path: string,
  bytes: Uint8Array,
): Promise<void> {
  await ensureDir(dirOf(path));
  await Deno.writeFile(path, bytes);
}
