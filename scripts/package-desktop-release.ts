import { DENO_CONFIG_FILE } from "../src/constants/files.ts";
import { APP_BUNDLE_FILE, APP_NAME } from "../src/constants/app.ts";
import {
  CLI_FLAG,
  POWERSHELL_COMMAND,
  POWERSHELL_FLAG,
} from "../src/constants/command.ts";
import {
  assert,
  hasContent,
  isEmpty,
  isNonEmptyString,
  isPresent,
  orElse,
} from "../src/guards.ts";
import { isMacOs, isWindows } from "../src/platform.ts";
import { decodeProcessOutput, pipedProcessOutput } from "../src/process-io.ts";
import { writeChecksums } from "./artifact-files.ts";
import { optionValue } from "./arguments.ts";
import type {
  ReleaseMetadata,
  ReleasePackageFile,
} from "../src/types/release.ts";

const DIST_ROOT = new URL("../dist/", import.meta.url);
const RELEASE_ROOT = new URL("release/", DIST_ROOT);
const MAC_APP = new URL(`${APP_BUNDLE_FILE}/`, DIST_ROOT);
const WINDOWS_APP = new URL(`${APP_NAME}/`, DIST_ROOT);
const WINDOWS_EXE = new URL(`${APP_NAME}.exe`, DIST_ROOT);
function metadataFileName(version: string): string {
  return `${APP_NAME}-v${version}-${platformName()}-${Deno.build.arch}-metadata.json`;
}

function pathOf(url: URL): string {
  const path = decodeURIComponent(url.pathname);
  return isWindows() ? path.replace(/^\/([A-Za-z]:)/, "$1") : path;
}

function platformName(): string {
  assert(
    isMacOs() || isWindows(),
    "Desktopreleases worden alleen voor macOS en Windows gebouwd.",
  );
  return isMacOs() ? "macOS" : "Windows";
}

async function projectVersion(): Promise<string> {
  const explicit = optionValue(CLI_FLAG.version);
  if (hasContent(explicit)) return orElse(explicit, "").replace(/^v/, "");
  const config = JSON.parse(await Deno.readTextFile(DENO_CONFIG_FILE)) as {
    version?: unknown;
  };
  assert(
    isNonEmptyString(config.version),
    "deno.json bevat geen bruikbaar versienummer.",
  );
  return config.version;
}

function sourceDirectory(): URL {
  return isMacOs() ? MAC_APP : WINDOWS_APP;
}

async function windowsArtifact(): Promise<URL> {
  const isDirectory = await Deno.stat(WINDOWS_APP)
    .then((stat) => stat.isDirectory)
    .catch(() => false);
  if (isDirectory) return WINDOWS_APP;
  const isFile = await Deno.stat(WINDOWS_EXE)
    .then((stat) => stat.isFile)
    .catch(() => false);
  assert(
    isFile,
    "Geen Windows-build gevonden in dist/CV-Maker(.exe).",
  );
  return WINDOWS_EXE;
}

async function assertSourceExists(source: URL): Promise<void> {
  if (isWindows()) {
    await windowsArtifact();
    return;
  }
  const stat = await Deno.stat(source);
  assert(stat.isDirectory, `${source.pathname} is geen gebouwde appmap.`);
}

async function run(command: string[]): Promise<void> {
  const output = await new Deno.Command(command[0], {
    args: command.slice(1),
    ...pipedProcessOutput(),
  }).output();
  assert(
    output.success,
    `${command[0]} mislukt: ${decodeProcessOutput(output.stderr)}`,
  );
}

async function packageMacOs(zipPath: string, dmgPath: string): Promise<void> {
  const source = pathOf(sourceDirectory());
  await run([
    "ditto",
    "-c",
    "-k",
    "--sequesterRsrc",
    "--keepParent",
    source,
    zipPath,
  ]);
  await run([
    "hdiutil",
    "create",
    "-volname",
    APP_NAME,
    "-srcfolder",
    source,
    "-ov",
    "-format",
    "UDZO",
    dmgPath,
  ]);
}

async function packageWindows(zipPath: string): Promise<void> {
  const source = await windowsArtifact();
  await run([
    POWERSHELL_COMMAND,
    POWERSHELL_FLAG.noProfile,
    POWERSHELL_FLAG.command,
    `Compress-Archive -LiteralPath '${
      pathOf(source)
    }' -DestinationPath '${zipPath}' -Force`,
  ]);
}

async function packageFiles(version: string): Promise<string[]> {
  const base = `${APP_NAME}-v${version}-${platformName()}-${Deno.build.arch}`;
  if (isMacOs()) {
    const zip = `${base}.zip`;
    const dmg = `${base}.dmg`;
    await packageMacOs(
      pathOf(new URL(zip, RELEASE_ROOT)),
      pathOf(new URL(dmg, RELEASE_ROOT)),
    );
    return [zip, dmg];
  }
  const zip = `${base}.zip`;
  await packageWindows(pathOf(new URL(zip, RELEASE_ROOT)));
  return [zip];
}

async function packageFile(path: string): Promise<ReleasePackageFile> {
  const stat = await Deno.stat(new URL(path, RELEASE_ROOT));
  return { path, bytes: stat.size };
}

async function writeMetadata(
  version: string,
  packages: string[],
): Promise<string> {
  const metadata: ReleaseMetadata = {
    version,
    generatedAt: new Date().toISOString(),
    platform: platformName(),
    architecture: Deno.build.arch,
    packages: await Promise.all(packages.map(packageFile)),
  };
  const fileName = metadataFileName(version);
  await Deno.writeTextFile(
    new URL(fileName, RELEASE_ROOT),
    `${JSON.stringify(metadata, null, 2)}\n`,
  );
  return fileName;
}

async function packageDesktopRelease(): Promise<void> {
  const source = sourceDirectory();
  await assertSourceExists(source);
  await Deno.mkdir(RELEASE_ROOT, { recursive: true });
  const version = await projectVersion();
  const packages = await packageFiles(version);
  assert(!isEmpty(packages), "Er zijn geen releasebestanden gemaakt.");
  const metadataFile = await writeMetadata(version, packages);
  await writeChecksums(RELEASE_ROOT, [...packages, metadataFile].sort());
  console.log(`Desktoprelease verpakt in ${pathOf(RELEASE_ROOT)}`);
}

if (isPresent(Deno.mainModule) && import.meta.url === Deno.mainModule) {
  await packageDesktopRelease();
}
