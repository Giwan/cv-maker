import { dirOf, joinPath } from "./paths.ts";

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

/** Vindt een vrij pad: `basis.ext`, en anders `basis-2.ext`, `basis-3.ext`, … */
export async function uniquePath(
  directory: string,
  base: string,
  extension: string,
): Promise<string> {
  await ensureDir(directory);
  let candidate = joinPath(directory, `${base}.${extension}`);
  let counter = 2;
  while (await exists(candidate)) {
    candidate = joinPath(directory, `${base}-${counter}.${extension}`);
    counter += 1;
  }
  return candidate;
}

async function exists(path: string): Promise<boolean> {
  try {
    await Deno.stat(path);
    return true;
  } catch {
    return false;
  }
}

export async function removeFile(path: string): Promise<void> {
  try {
    await Deno.remove(path);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
}
