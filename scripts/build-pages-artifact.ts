import { assert, hasContent, isEmpty } from "../src/guards.ts";

const SITE_ROOT = new URL("../dist/site/", import.meta.url);
const APP_ROOT = new URL("../dist/web/", import.meta.url);
const OUTPUT_ROOT = new URL("../dist/pages/", import.meta.url);
const CHECKSUM_FILE = "SHA256SUMS.txt";
const FILE_LIST_FILE = "artifact-files.txt";

async function ensureReadable(root: URL): Promise<void> {
  const stat = await Deno.stat(root);
  assert(stat.isDirectory, `${root.pathname} is geen buildmap.`);
}

async function filesUnder(root: URL, prefix = ""): Promise<string[]> {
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

async function copyTree(source: URL, target: URL): Promise<string[]> {
  const files = await filesUnder(source);
  for (const file of files) {
    const destination = new URL(file, target);
    await Deno.mkdir(new URL("./", destination), { recursive: true });
    await Deno.copyFile(new URL(file, source), destination);
  }
  return files;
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

async function checksumLines(files: string[]): Promise<string[]> {
  const lines: string[] = [];
  for (const file of files) {
    const bytes = await Deno.readFile(new URL(file, OUTPUT_ROOT));
    lines.push(`${await sha256Hex(bytes)}  ${file}`);
  }
  return lines;
}

async function writeChecksums(files: string[]): Promise<void> {
  const lines = await checksumLines(files);
  await Deno.writeTextFile(
    new URL(CHECKSUM_FILE, OUTPUT_ROOT),
    `${lines.join("\n")}\n`,
  );
}

async function writeFileList(files: string[]): Promise<void> {
  await Deno.writeTextFile(
    new URL(FILE_LIST_FILE, OUTPUT_ROOT),
    `${[...files, CHECKSUM_FILE, FILE_LIST_FILE].sort().join("\n")}\n`,
  );
}

async function buildPagesArtifact(): Promise<void> {
  await ensureReadable(SITE_ROOT);
  await ensureReadable(APP_ROOT);
  await Deno.remove(OUTPUT_ROOT, { recursive: true }).catch(() => undefined);
  await Deno.mkdir(OUTPUT_ROOT, { recursive: true });
  const appFiles = await copyTree(APP_ROOT, new URL("app/", OUTPUT_ROOT));
  const files = [
    ...await copyTree(SITE_ROOT, OUTPUT_ROOT),
    ...appFiles.map((file) => `app/${file}`),
  ].sort();
  assert(hasContent(files), "Het gecombineerde Pages-artefact is leeg.");
  await writeChecksums(files);
  await writeFileList(files);
}

await buildPagesArtifact();
