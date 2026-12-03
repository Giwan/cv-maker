import { PROBE_IMMUTABLE_PREFIX } from "./constants/probe.ts";

const PROBE_ASSET_DIR = new URL("../dist/web-probe/", import.meta.url);

export async function readProbeAsset(name: string): Promise<string> {
  return await Deno.readTextFile(new URL(name, PROBE_ASSET_DIR));
}

export function isImmutableProbeAsset(name: string): boolean {
  return name.startsWith(PROBE_IMMUTABLE_PREFIX);
}
