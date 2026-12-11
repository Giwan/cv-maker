import {
  APP_BUNDLE_FILE,
  APP_ENTRYPOINT,
  APP_IDENTIFIER,
  APP_NAME,
  DESKTOP_BACKEND,
} from "../src/constants/app.ts";
import {
  macBundleExecutablePath,
  macBundleInfoPlistPath,
} from "../src/app-bundle-paths.ts";
import { assert, isPresent, isRecord } from "../src/guards.ts";
import { joinPath } from "../src/paths.ts";
import { decodeProcessOutput, pipedProcessOutput } from "../src/process-io.ts";
import {
  CLI_FLAG,
  DESKTOP_COMMAND,
  DESKTOP_PERMISSION_ARGS,
} from "../src/constants/command.ts";
import { ensureDir, removePathIfExists } from "../src/storage.ts";
import { copyDirectory } from "./copy-directory.ts";

const PLIST_BUDDY = "/usr/libexec/PlistBuddy";
const CODESIGN_COMMAND = "codesign";

export function projectRoot(): string {
  return decodeURIComponent(new URL("../", import.meta.url).pathname);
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
    ...pipedProcessOutput(),
  }).output();
  assert(
    output.success,
    `${executable} mislukt: ${decodeProcessOutput(output.stderr).trim()}`,
  );
}

export async function denoCacheDir(): Promise<string> {
  const output = await new Deno.Command(Deno.execPath(), {
    args: ["info", CLI_FLAG.json],
    ...pipedProcessOutput(),
  }).output();
  assert(
    output.success,
    `deno info mislukt: ${decodeProcessOutput(output.stderr).trim()}`,
  );
  const info: unknown = JSON.parse(decodeProcessOutput(output.stdout));
  assert(isRecord(info), "deno info gaf geen cachemap terug.");
  const denoDir = info.denoDir;
  assert(typeof denoDir === "string", "deno info gaf geen cachemap terug.");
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
    DESKTOP_COMMAND,
    ...DESKTOP_PERMISSION_ARGS,
    CLI_FLAG.include,
    "src/ui",
    APP_ENTRYPOINT,
  ], projectRoot());
}

async function cachedWebviewApp(): Promise<string> {
  const existing = await findCachedWebviewApp();
  if (isPresent(existing)) return existing;
  await downloadWebviewBackend();
  const downloaded = await findCachedWebviewApp();
  assert(
    isPresent(downloaded),
    "Het laufey-webview-backend ontbreekt in de Deno-cache.",
  );
  return downloaded;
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

async function copyBackend(source: string, target: string): Promise<void> {
  await removePathIfExists(target, true);
  await copyDirectory(source, target);
}

export async function linkDevelopmentBackend(root: string): Promise<void> {
  const alias = joinPath(developmentBuildPath(root), DESKTOP_BACKEND.appFile);
  await removePathIfExists(alias, true);
  await Deno.symlink(APP_BUNDLE_FILE, alias);
}

export function launcherScript(): string {
  return `#!/bin/sh
DIR="$(cd "$(dirname "$0")" && pwd -P)"
exec "$DIR/${APP_NAME}" "$@"
`;
}

async function brandBinary(appPath: string): Promise<void> {
  const launcher = macBundleExecutablePath(appPath, DESKTOP_BACKEND.binaryFile);
  const branded = macBundleExecutablePath(appPath, APP_NAME);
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
  const plist = macBundleInfoPlistPath(appPath);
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
