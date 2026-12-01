import {
  APP_BUNDLE_FILE,
  APP_IDENTIFIER,
  APP_NAME,
  DESKTOP_BACKEND,
} from "../src/constants/app.ts";
import { isPresent, isRecord } from "../src/guards.ts";
import { joinPath } from "../src/paths.ts";
import { ensureDir } from "../src/storage.ts";

const PLIST_BUDDY = "/usr/libexec/PlistBuddy";
const COPY_COMMAND = "cp";
const CODESIGN_COMMAND = "codesign";

export function projectRoot(): string {
  return decodeURIComponent(new URL("../", import.meta.url).pathname);
}

function decode(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await Deno.stat(path);
    return true;
  } catch {
    return false;
  }
}

async function runTool(
  executable: string,
  args: string[],
  cwd?: string,
): Promise<void> {
  const output = await new Deno.Command(executable, {
    args,
    cwd,
    stdout: "piped",
    stderr: "piped",
  }).output();
  if (output.success) return;
  throw new Error(`${executable} mislukt: ${decode(output.stderr).trim()}`);
}

export async function denoCacheDir(): Promise<string> {
  const output = await new Deno.Command(Deno.execPath(), {
    args: ["info", "--json"],
    stdout: "piped",
    stderr: "piped",
  }).output();
  if (!output.success) {
    throw new Error(`deno info mislukt: ${decode(output.stderr).trim()}`);
  }
  const info: unknown = JSON.parse(decode(output.stdout));
  if (!isRecord(info)) throw new Error("deno info gaf geen cachemap terug.");
  const denoDir = info.denoDir;
  if (typeof denoDir !== "string") {
    throw new Error("deno info gaf geen cachemap terug.");
  }
  return denoDir;
}

function versionNumbers(value: string): number[] {
  return value.split(".").map((part) => Number.parseInt(part, 10) || 0);
}

function compareVersions(left: string, right: string): number {
  const leftParts = versionNumbers(left);
  const rightParts = versionNumbers(right);
  const count = Math.max(leftParts.length, rightParts.length);
  for (let index = 0; index < count; index += 1) {
    const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

async function cachedVersions(cacheDir: string): Promise<string[]> {
  const root = joinPath(cacheDir, DESKTOP_BACKEND.cacheDirectory);
  if (!await pathExists(root)) return [];
  const versions: string[] = [];
  for await (const entry of Deno.readDir(root)) {
    if (entry.isDirectory) versions.push(entry.name);
  }
  return versions.sort((left, right) => compareVersions(right, left));
}

export async function findCachedWebviewApp(): Promise<string | null> {
  const cacheDir = await denoCacheDir();
  for (const version of await cachedVersions(cacheDir)) {
    const app = joinPath(
      cacheDir,
      DESKTOP_BACKEND.cacheDirectory,
      version,
      DESKTOP_BACKEND.kind,
      Deno.build.target,
      DESKTOP_BACKEND.appFile,
    );
    if (await pathExists(app)) return app;
  }
  return null;
}

async function downloadWebviewBackend(): Promise<void> {
  await runTool(Deno.execPath(), [
    "desktop",
    "--allow-read",
    "--allow-write",
    "--allow-env",
    "--include",
    "src/ui",
    "main.ts",
  ], projectRoot());
}

async function cachedWebviewApp(): Promise<string> {
  const existing = await findCachedWebviewApp();
  if (isPresent(existing)) return existing;
  await downloadWebviewBackend();
  const downloaded = await findCachedWebviewApp();
  if (isPresent(downloaded)) return downloaded;
  throw new Error("Het laufey-webview-backend ontbreekt in de Deno-cache.");
}

function developmentRoot(): string {
  return joinPath(projectRoot(), DESKTOP_BACKEND.developmentDirectory);
}

function developmentBuildPath(root: string): string {
  return joinPath(root, DESKTOP_BACKEND.kind, "build");
}

export function developmentAppPath(root: string): string {
  return joinPath(developmentBuildPath(root), APP_BUNDLE_FILE);
}

async function removeExistingPath(path: string): Promise<void> {
  try {
    await Deno.lstat(path);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return;
    throw error;
  }
  await Deno.remove(path, { recursive: true });
}

async function copyBackend(source: string, target: string): Promise<void> {
  await removeExistingPath(target);
  await runTool(COPY_COMMAND, ["-R", source, target]);
}

export async function linkDevelopmentBackend(root: string): Promise<void> {
  const alias = joinPath(developmentBuildPath(root), DESKTOP_BACKEND.appFile);
  await removeExistingPath(alias);
  await Deno.symlink(APP_BUNDLE_FILE, alias);
}

export function launcherScript(): string {
  return `#!/bin/sh
DIR="$(cd "$(dirname "$0")" && pwd -P)"
exec "$DIR/${APP_NAME}" "$@"
`;
}

async function brandBinary(appPath: string): Promise<void> {
  const macosDir = joinPath(appPath, "Contents", "MacOS");
  const launcher = joinPath(macosDir, DESKTOP_BACKEND.binaryFile);
  const branded = joinPath(macosDir, APP_NAME);
  await Deno.rename(launcher, branded);
  await runTool(CODESIGN_COMMAND, [
    "-s",
    "-",
    "--identifier",
    APP_IDENTIFIER,
    "-f",
    branded,
  ]);
  await Deno.writeTextFile(launcher, launcherScript());
  await Deno.chmod(launcher, 0o755);
}

async function plistCommand(command: string, plist: string): Promise<void> {
  await runTool(PLIST_BUDDY, ["-c", command, plist]);
}

async function ensureDisplayName(plist: string): Promise<void> {
  try {
    await plistCommand(`Add :CFBundleDisplayName string ${APP_NAME}`, plist);
  } catch {
    await plistCommand(`Set :CFBundleDisplayName ${APP_NAME}`, plist);
  }
}

async function brandPlist(appPath: string): Promise<void> {
  const plist = joinPath(appPath, "Contents", "Info.plist");
  await plistCommand(`Set :CFBundleExecutable ${APP_NAME}`, plist);
  await plistCommand(`Set :CFBundleName ${APP_NAME}`, plist);
  await plistCommand(`Set :CFBundleIdentifier ${APP_IDENTIFIER}`, plist);
  await ensureDisplayName(plist);
}

export async function prepareLaufeyDevDir(
  root = developmentRoot(),
  source?: string,
): Promise<string> {
  source ??= await cachedWebviewApp();
  const target = developmentAppPath(root);
  await ensureDir(developmentBuildPath(root));
  await copyBackend(source, target);
  await brandBinary(target);
  await brandPlist(target);
  await linkDevelopmentBackend(root);
  return root;
}
