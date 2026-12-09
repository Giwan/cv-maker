import { buildPublicSite } from "./build-public-site.ts";
import { serveStatic } from "./serve-static.ts";

const SITE_SOURCE = "site";
const SITE_OUTPUT = "dist/site";
const SITE_PORT = 8001;
const REBUILD_DELAY_MS = 100;

let rebuildTimer: ReturnType<typeof setTimeout> | undefined;

async function rebuildSite(): Promise<void> {
  try {
    await buildPublicSite();
    console.log("Site rebuilt; refresh the browser.");
  } catch (error) {
    console.error("Site rebuild failed:", error);
  }
}

function scheduleRebuild(): void {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => void rebuildSite(), REBUILD_DELAY_MS);
}

async function watchSiteSource(): Promise<void> {
  for await (const _ of Deno.watchFs(SITE_SOURCE)) {
    scheduleRebuild();
  }
}

async function main(): Promise<void> {
  await buildPublicSite();
  await serveStatic(SITE_OUTPUT, SITE_PORT);
  await watchSiteSource();
}

if (import.meta.main) await main();
