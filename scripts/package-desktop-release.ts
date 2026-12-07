import { assert, hasContent, isEmpty, isPresent } from "../src/guards.ts";
import { isMacOs, isWindows } from "../src/platform.ts";
import type {
  ReleaseMetadata,
  ReleasePackageFile,
} from "../src/types/release.ts";

const DIST_ROOT = new URL("../dist/", import.meta.url);
const RELEASE_ROOT = new URL("release/", DIST_ROOT);
const MAC_APP = new URL("CV-Maker.app/", DIST_ROOT);
const WINDOWS_APP = new URL("CV-Maker/", DIST_ROOT);
const WINDOWS_EXE = new URL("CV-Maker.exe", DIST_ROOT);
const CHECKSUM_FILE = "SHA256SUMS.txt";
function metadataFileName(version: string): string {
  return `CV-Maker-v${version}-${platformName()}-${Deno.build.arch}-metadata.json`;
}

function pathOf(url: URL): string {
  const path = decodeURIComponent(url.pathname);
  return isWindows() ? path.replace(/^\/([A-Za-z]:)/, "$1") : path;
}

function platformName(): string {
  if (isMacOs()) return "macOS";
  if (isWindows()) return "Windows";
  throw new Error(
    "Desktopreleases worden alleen voor macOS en Windows gebouwd.",
  );
}

function optionValue(name: string): string | null {
  const index = Deno.args.indexOf(name);
  return index >= 0 ? Deno.args[index + 1] ?? null : null;
}

async function projectVersion(): Promise<string> {
  const explicit = optionValue("--version");
  if (hasContent(explicit)) return (explicit ?? "").replace(/^v/, "");
  const config = JSON.parse(await Deno.readTextFile("deno.json")) as {
    version?: unknown;
  };
  assert(
    typeof config.version === "string" && hasContent(config.version),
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
  if (isFile) return WINDOWS_EXE;
  throw new Error("Geen Windows-build gevonden in dist/CV-Maker(.exe).");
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
    stdout: "piped",
    stderr: "piped",
  }).output();
  assert(
    output.success,
    `${command[0]} mislukt: ${new TextDecoder().decode(output.stderr)}`,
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
    "CV-Maker",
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
    "powershell.exe",
    "-NoProfile",
    "-Command",
    `Compress-Archive -LiteralPath '${
      pathOf(source)
    }' -DestinationPath '${zipPath}' -Force`,
  ]);
}

async function packageFiles(version: string): Promise<string[]> {
  const base = `CV-Maker-v${version}-${platformName()}-${Deno.build.arch}`;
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

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    bytes.buffer as ArrayBuffer,
  );
  return [...new Uint8Array(digest)].map((byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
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

async function writeChecksums(files: string[]): Promise<void> {
  const lines: string[] = [];
  for (const file of files) {
    const bytes = await Deno.readFile(new URL(file, RELEASE_ROOT));
    lines.push(`${await sha256Hex(bytes)}  ${file}`);
  }
  await Deno.writeTextFile(
    new URL(CHECKSUM_FILE, RELEASE_ROOT),
    `${lines.join("\n")}\n`,
  );
}

async function packageDesktopRelease(): Promise<void> {
  const source = sourceDirectory();
  await assertSourceExists(source);
  await Deno.mkdir(RELEASE_ROOT, { recursive: true });
  const version = await projectVersion();
  const packages = await packageFiles(version);
  assert(!isEmpty(packages), "Er zijn geen releasebestanden gemaakt.");
  const metadataFile = await writeMetadata(version, packages);
  await writeChecksums([...packages, metadataFile].sort());
  console.log(`Desktoprelease verpakt in ${pathOf(RELEASE_ROOT)}`);
}

if (isPresent(Deno.mainModule) && import.meta.url === Deno.mainModule) {
  await packageDesktopRelease();
}
