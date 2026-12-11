import { assert } from "../src/guards.ts";
import { fileNameOf, joinPath } from "../src/paths.ts";
import { decodeProcessOutput, pipedProcessOutput } from "../src/process-io.ts";
import { removePathIfExists } from "../src/storage.ts";

const COPY_COMMAND = "cp";
const COPY_FLAG = {
  cloneRecursive: "-cR",
  recursive: "-R",
} as const;

async function copyOutput(args: string[]): Promise<Deno.CommandOutput> {
  return await new Deno.Command(COPY_COMMAND, {
    args,
    ...pipedProcessOutput(),
  }).output();
}

async function copyWithFallback(
  source: string,
  destination: string,
  cleanupPath: string,
): Promise<void> {
  const clone = await copyOutput([
    COPY_FLAG.cloneRecursive,
    source,
    destination,
  ]);
  if (clone.success) return;
  await removePathIfExists(cleanupPath, true);
  const copy = await copyOutput([COPY_FLAG.recursive, source, destination]);
  assert(
    copy.success,
    `Kopiëren mislukt: ${decodeProcessOutput(copy.stderr)}`,
  );
}

export async function copyDirectory(
  source: string,
  target: string,
): Promise<void> {
  await copyWithFallback(source, target, target);
}

export async function copyDirectoryInto(
  source: string,
  parent: string,
): Promise<string> {
  const target = joinPath(parent, fileNameOf(source));
  await copyWithFallback(source, parent, target);
  return target;
}
