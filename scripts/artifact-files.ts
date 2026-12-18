import {
  ARTIFACT_FILE,
  DIGEST_ALGORITHM_SHA256,
  PLATFORM_METADATA_SUFFIX,
} from "../src/constants/artifacts.ts";
import { arrayBufferFromBytes } from "../src/binary.ts";
import { isEmpty } from "../src/guards.ts";
import { newlineTerminatedText } from "../src/text-lines.ts";

export function isArtifactListFile(file: string): boolean {
  return file === ARTIFACT_FILE.list;
}

export function isReleaseMetadataFile(file: string): boolean {
  return file === ARTIFACT_FILE.releaseMetadata;
}

export function hasPlatformMetadataSuffix(file: string): boolean {
  return file.endsWith(PLATFORM_METADATA_SUFFIX);
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest(
    DIGEST_ALGORITHM_SHA256,
    arrayBufferFromBytes(bytes),
  );
  return [...new Uint8Array(digest)].map((byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

async function checksumLine(root: URL, file: string): Promise<string> {
  const bytes = await Deno.readFile(new URL(file, root));
  return `${await sha256Hex(bytes)}  ${file}`;
}

export async function checksumLines(
  root: URL,
  files: string[],
): Promise<string[]> {
  return await Promise.all(files.map((file) => checksumLine(root, file)));
}

export async function writeChecksums(
  root: URL,
  files: string[],
): Promise<void> {
  const lines = await checksumLines(root, files);
  await Deno.writeTextFile(
    new URL(ARTIFACT_FILE.checksum, root),
    newlineTerminatedText(lines),
  );
}

export async function filesUnder(root: URL, prefix = ""): Promise<string[]> {
  const files: string[] = [];
  for await (const entry of Deno.readDir(root)) {
    const path = isEmpty(prefix) ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory) {
      files.push(...await filesUnder(new URL(`${entry.name}/`, root), path));
    } else if (entry.isFile) {
      files.push(path);
    }
  }
  return files;
}
