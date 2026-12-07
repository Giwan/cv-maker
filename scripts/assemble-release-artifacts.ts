import { assert, hasContent, isEmpty, isPresent } from "../src/guards.ts";
import type {
  ReleaseArtifactsMetadata,
  ReleaseInputFile,
  ReleaseMetadata,
  ReleasePlatformArtifact,
} from "../src/types/release.ts";

const CHECKSUM_FILE = "SHA256SUMS.txt";
const METADATA_FILE = "release-metadata.json";

function optionValue(name: string): string | null {
  const index = Deno.args.indexOf(name);
  return index >= 0 ? Deno.args[index + 1] ?? null : null;
}

function requiredOption(name: string): string {
  const value = optionValue(name);
  assert(hasContent(value), `${name} is verplicht.`);
  return value ?? "";
}

function inputRoot(): URL {
  return new URL(`${requiredOption("--input")}/`, `file://${Deno.cwd()}/`);
}

function outputRoot(): URL {
  return new URL(`${requiredOption("--output")}/`, `file://${Deno.cwd()}/`);
}

function directoryUrl(root: URL, name: string): URL {
  return new URL(`${name}/`, root);
}

function fileUrl(root: URL, name: string): URL {
  return new URL(name, root);
}

async function collectEntry(
  root: URL,
  prefix: string,
  entry: Deno.DirEntry,
): Promise<ReleaseInputFile[]> {
  const relativePath = isEmpty(prefix) ? entry.name : `${prefix}/${entry.name}`;
  if (!entry.isDirectory) {
    return [{ url: fileUrl(root, entry.name), relativePath }];
  }
  return await collectFiles(directoryUrl(root, entry.name), relativePath);
}

async function collectFiles(
  root: URL,
  prefix = "",
): Promise<ReleaseInputFile[]> {
  const files: ReleaseInputFile[] = [];
  for await (const entry of Deno.readDir(root)) {
    files.push(...await collectEntry(root, prefix, entry));
  }
  return files;
}

function isPlatformMetadata(file: ReleaseInputFile): boolean {
  return file.relativePath.endsWith("-metadata.json") &&
    file.relativePath !== METADATA_FILE;
}

async function readPlatformMetadata(
  file: ReleaseInputFile,
): Promise<ReleaseMetadata> {
  return JSON.parse(await Deno.readTextFile(file.url)) as ReleaseMetadata;
}

async function copyPackage(
  metadataFile: ReleaseInputFile,
  output: URL,
  path: string,
): Promise<ReleaseInputFile> {
  const source = fileUrl(metadataFile.url, path);
  const target = fileUrl(output, path);
  await Deno.copyFile(source, target);
  return { url: target, relativePath: path };
}

async function copyPlatformPackages(
  metadataFile: ReleaseInputFile,
  metadata: ReleaseMetadata,
  output: URL,
): Promise<ReleasePlatformArtifact> {
  await Promise.all(
    metadata.packages.map((file) =>
      copyPackage(metadataFile, output, file.path)
    ),
  );
  return {
    version: metadata.version,
    platform: metadata.platform,
    architecture: metadata.architecture,
    packages: metadata.packages,
  };
}

async function copyArtifact(
  metadataFile: ReleaseInputFile,
  output: URL,
): Promise<ReleasePlatformArtifact> {
  const metadata = await readPlatformMetadata(metadataFile);
  return await copyPlatformPackages(metadataFile, metadata, output);
}

function releaseVersion(artifacts: ReleasePlatformArtifact[]): string {
  assert(!isEmpty(artifacts), "Er zijn geen platformartefacten gevonden.");
  return artifacts[0].version;
}

function assertSameVersion(
  artifacts: ReleasePlatformArtifact[],
  version: string,
): void {
  for (const artifact of artifacts) {
    assert(
      artifact.version === version,
      `Platformversie ${artifact.version} hoort niet bij versie ${version}.`,
    );
  }
}

async function writeAggregateMetadata(
  artifacts: ReleasePlatformArtifact[],
  output: URL,
): Promise<string> {
  const version = releaseVersion(artifacts);
  assertSameVersion(artifacts, version);
  const metadata: ReleaseArtifactsMetadata = {
    version,
    generatedAt: new Date().toISOString(),
    artifacts,
  };
  await Deno.writeTextFile(
    fileUrl(output, METADATA_FILE),
    `${JSON.stringify(metadata, null, 2)}\n`,
  );
  return version;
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

function packagePaths(artifacts: ReleasePlatformArtifact[]): string[] {
  return artifacts.flatMap((artifact) =>
    artifact.packages.map((file) => file.path)
  );
}

async function writeChecksums(
  files: string[],
  output: URL,
): Promise<void> {
  const lines: string[] = [];
  for (const file of files) {
    const bytes = await Deno.readFile(fileUrl(output, file));
    lines.push(`${await sha256Hex(bytes)}  ${file}`);
  }
  await Deno.writeTextFile(
    fileUrl(output, CHECKSUM_FILE),
    `${lines.join("\n")}\n`,
  );
}

async function assembleReleaseArtifacts(): Promise<void> {
  const input = inputRoot();
  const output = outputRoot();
  await Deno.mkdir(output, { recursive: true });
  const files = await collectFiles(input);
  const metadataFiles = files.filter(isPlatformMetadata);
  assert(!isEmpty(metadataFiles), "Er zijn geen platformmetadata gevonden.");
  const artifacts = await Promise.all(
    metadataFiles.map((file) => copyArtifact(file, output)),
  );
  await writeAggregateMetadata(artifacts, output);
  await writeChecksums(
    [...packagePaths(artifacts), METADATA_FILE].sort(),
    output,
  );
  console.log(
    `Releaseartefacten verzameld in ${decodeURIComponent(output.pathname)}`,
  );
}

if (isPresent(Deno.mainModule) && import.meta.url === Deno.mainModule) {
  await assembleReleaseArtifacts();
}
