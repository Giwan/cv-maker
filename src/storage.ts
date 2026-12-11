import { dirOf, joinPath } from "./paths.ts";

function isAlreadyExists(error: unknown): boolean {
  return error instanceof Deno.errors.AlreadyExists;
}

function isNotFound(error: unknown): boolean {
  return error instanceof Deno.errors.NotFound;
}

export async function ensureDir(path: string): Promise<void> {
  try {
    await Deno.mkdir(path, { recursive: true });
  } catch (error) {
    if (!isAlreadyExists(error)) throw error;
  }
}

export async function readJson<T>(path: string): Promise<T | null> {
  try {
    const text = await Deno.readTextFile(path);
    return JSON.parse(text) as T;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function writeJsonAtomic(
  path: string,
  value: unknown,
): Promise<void> {
  await ensureDir(dirOf(path));
  const temp = `${path}.tmp`;
  await Deno.writeTextFile(temp, JSON.stringify(value, null, 2));
  await Deno.rename(temp, path);
}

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
    if (!isNotFound(error)) throw error;
  }
}

export async function removePathIfExists(
  path: string,
  recursive = false,
): Promise<void> {
  try {
    await Deno.remove(path, { recursive });
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }
}
