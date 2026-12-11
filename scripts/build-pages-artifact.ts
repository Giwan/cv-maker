import { ARTIFACT_FILE, PAGES_APP_PREFIX } from "../src/constants/artifacts.ts";
import { assert, hasContent } from "../src/guards.ts";
import { newlineTerminatedText } from "../src/text-lines.ts";
import { filesUnder, writeChecksums } from "./artifact-files.ts";

const SITE_ROOT = new URL("../dist/site/", import.meta.url);
const APP_ROOT = new URL("../dist/web/", import.meta.url);
const OUTPUT_ROOT = new URL("../dist/pages/", import.meta.url);

async function ensureReadable(root: URL): Promise<void> {
  const stat = await Deno.stat(root);
  assert(stat.isDirectory, `${root.pathname} is geen buildmap.`);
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

async function writeFileList(files: string[]): Promise<void> {
  const artifactFiles = [
    ...files,
    ARTIFACT_FILE.checksum,
    ARTIFACT_FILE.list,
  ].sort();
  await Deno.writeTextFile(
    new URL(ARTIFACT_FILE.list, OUTPUT_ROOT),
    newlineTerminatedText(artifactFiles),
  );
}

async function buildPagesArtifact(): Promise<void> {
  await ensureReadable(SITE_ROOT);
  await ensureReadable(APP_ROOT);
  await Deno.remove(OUTPUT_ROOT, { recursive: true }).catch(() => undefined);
  await Deno.mkdir(OUTPUT_ROOT, { recursive: true });
  const appFiles = await copyTree(
    APP_ROOT,
    new URL(PAGES_APP_PREFIX, OUTPUT_ROOT),
  );
  const files = [
    ...await copyTree(SITE_ROOT, OUTPUT_ROOT),
    ...appFiles.map((file) => `${PAGES_APP_PREFIX}${file}`),
  ].sort();
  assert(hasContent(files), "Het gecombineerde Pages-artefact is leeg.");
  await writeChecksums(OUTPUT_ROOT, files);
  await writeFileList(files);
}

await buildPagesArtifact();
