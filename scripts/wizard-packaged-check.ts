import { DIST_DIRECTORY } from "../src/constants/artifacts.ts";
import { APP_BUNDLE_FILE, DESKTOP_BACKEND } from "../src/constants/app.ts";
import {
  CLI_FLAG,
  DESKTOP_COMMAND,
  DESKTOP_PERMISSION_ARGS,
  PROCESS_SIGNAL,
} from "../src/constants/command.ts";
import { ENV_VAR } from "../src/constants/environment.ts";
import {
  HARNESS_MARKER,
  HARNESS_TEXT,
  WIZARD_HARNESS_NAME,
} from "../src/constants/harness.ts";
import {
  CACHE_CONTROL,
  CONTENT_TYPE,
  HTTP_HEADER,
} from "../src/constants/static-assets.ts";
import { APP_BUNDLE_DIRECTORY } from "../src/constants/app-bundle.ts";
import {
  assert,
  hasContent,
  isNonEmptyString,
  isPresent,
  orElse,
} from "../src/guards.ts";
import { macBundleExecutablePath } from "../src/app-bundle-paths.ts";
import { joinPath } from "../src/paths.ts";
import { isMacOs } from "../src/platform.ts";
import { decodeProcessOutput, pipedProcessOutput } from "../src/process-io.ts";
import { CONCEPT_FILE } from "../src/constants/files.ts";
import { QID } from "../src/constants/qids.ts";
import { copyDirectoryInto } from "./copy-directory.ts";
import type { HarnessOutcome } from "../src/types/wizard-harness.ts";
import { splitLines } from "../src/text-lines.ts";
import { joinList } from "../src/text-list.ts";

const ROOT = new URL("../", import.meta.url).pathname;
const HIDDEN_SUFFIX = ".hidden-for-proof";
const BOOT_TIMEOUT_MS = 20000;
const HARNESS_TIMEOUT_MS = 300000;
const SAVE_TIMEOUT_MS = 5000;
const NOT_FOUND = 404;
const ASSET_PATTERN = /"\.\/(assets\/[^"]+\.js)"/;
const RETIRED_PROBE_PATH = "/probe/";
const RETIRED_APP_SCRIPT_PATH = "/app.js";

const failures: string[] = [];

function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(name);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function captureOutput(child: Deno.ChildProcess) {
  let buffer = "";
  const readers = [
    child.stdout.pipeThrough(new TextDecoderStream()).getReader(),
    child.stderr.pipeThrough(new TextDecoderStream()).getReader(),
  ];
  const swallow = () => {};
  const readAll = async (reader: ReadableStreamDefaultReader<string>) => {
    try {
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) return;
        buffer += chunk.value;
      }
    } catch {
      return;
    } finally {
      reader.releaseLock();
    }
  };
  const reading = readers.map((reader) => readAll(reader));
  const close = async () => {
    await Promise.all(readers.map((reader) => reader.cancel().catch(swallow)));
    await Promise.allSettled(reading);
  };
  return { text: () => buffer, close };
}

const LISTENING_PATTERN = /Listening on (http:\/\/\S+)/;

async function discoverBaseUrl(output: () => string): Promise<string | null> {
  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const match = output().match(LISTENING_PATTERN);
    if (isPresent(match)) return match[1].replace(/\/+$/, "");
    await sleep(200);
  }
  return null;
}

async function cloneApp(appPath: string, target: string): Promise<string> {
  return await copyDirectoryInto(appPath, target);
}

async function renameWizardDist(): Promise<() => Promise<void>> {
  const original = joinPath(ROOT, APP_BUNDLE_DIRECTORY);
  const hidden = original + HIDDEN_SUFFIX;
  await Deno.rename(original, hidden);
  return async () => {
    await Deno.rename(hidden, original);
  };
}

async function assetSizes(): Promise<Map<string, number>> {
  const sizes = new Map<string, number>();
  const assetsDir = joinPath(ROOT, APP_BUNDLE_DIRECTORY, "assets");
  for await (const entry of Deno.readDir(assetsDir)) {
    if (!entry.isFile) continue;
    const stat = await Deno.stat(joinPath(assetsDir, entry.name));
    sizes.set(entry.name, stat.size);
  }
  return sizes;
}

async function waitForServer(base: string): Promise<boolean> {
  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(base + "/");
      await response.body?.cancel();
      if (response.ok) return true;
    } catch {
      await sleep(200);
      continue;
    }
    await sleep(200);
  }
  return false;
}

async function retiredPathProof(base: string, path: string): Promise<void> {
  const response = await fetch(base + path);
  check(
    `afgeschafte route ${path} geeft 404`,
    response.status === NOT_FOUND,
    String(response.status),
  );
  await response.body?.cancel();
}

async function wizardHttpProof(
  base: string,
  sizes: Map<string, number>,
): Promise<void> {
  const html = await fetch(base + "/");
  check("wizard 200", html.ok, String(html.status));
  check(
    "wizard content-type",
    orElse(html.headers.get(HTTP_HEADER.contentType), "").includes(
      CONTENT_TYPE.html,
    ),
  );
  check(
    "wizard html no-store",
    orElse(html.headers.get(HTTP_HEADER.cacheControl), "").includes(
      CACHE_CONTROL.noStore,
    ),
  );
  const body = await html.text();
  const match = body.match(ASSET_PATTERN);
  check(
    "wizard html verwijst naar hashed asset",
    isPresent(match),
    body.slice(0, 120),
  );
  if (!match) return;

  const asset = await fetch(base + "/" + match[1]);
  check("hashed asset 200", asset.ok, String(asset.status));
  check(
    "hashed asset content-type",
    orElse(asset.headers.get(HTTP_HEADER.contentType), "").includes(
      CONTENT_TYPE.javascript,
    ),
  );
  check(
    "hashed asset immutable cache",
    orElse(asset.headers.get(HTTP_HEADER.cacheControl), "").includes(
      CACHE_CONTROL.immutable,
    ),
  );
  const bytes = new Uint8Array(await asset.arrayBuffer());
  const name = orElse(match[1].split("/").pop(), "");
  const expected = sizes.get(name);
  check(
    "hashed asset bytegrootte",
    isPresent(expected) && bytes.byteLength === expected,
    `${bytes.byteLength} vs ${orElse(expected, "onbekend")}`,
  );

  await retiredPathProof(base, RETIRED_PROBE_PATH);
  await retiredPathProof(base, RETIRED_APP_SCRIPT_PATH);
}

function harnessEnvironment(
  url: string,
  harnessOutputRoot: string,
): Record<string, string> {
  return {
    [ENV_VAR.wizardHarnessUrl]: url,
    [ENV_VAR.dataDir]: joinPath(harnessOutputRoot, "data"),
    [ENV_VAR.exportDir]: joinPath(harnessOutputRoot, "exports"),
  };
}

async function runWebviewHarness(
  url: string,
  harnessOutputRoot: string,
): Promise<void> {
  const child = new Deno.Command(Deno.execPath(), {
    args: [
      DESKTOP_COMMAND,
      CLI_FLAG.hmr,
      ...DESKTOP_PERMISSION_ARGS,
      CLI_FLAG.output,
      joinPath(harnessOutputRoot, WIZARD_HARNESS_NAME),
      joinPath("scripts", "wizard-webview-harness.ts"),
    ],
    cwd: ROOT,
    env: harnessEnvironment(url, harnessOutputRoot),
    ...pipedProcessOutput(),
  }).spawn();
  const result = await Promise.race([
    child.output(),
    sleep(HARNESS_TIMEOUT_MS).then(() => null),
  ]);
  if (!isPresent(result)) {
    try {
      child.kill(PROCESS_SIGNAL.kill);
    } catch {
      void 0;
    }
    check("webview-harness binnen timeout", false);
    return;
  }
  const out = decodeProcessOutput(result.stdout);
  const err = decodeProcessOutput(result.stderr);
  const line = splitLines(out).find((part) => part.includes(HARNESS_MARKER));
  if (!isPresent(line)) {
    console.log(err.slice(-800));
    check("webview-harness markeerregel", false, out.slice(-200));
    return;
  }
  const outcome = JSON.parse(
    line.slice(line.indexOf(HARNESS_MARKER) + HARNESS_MARKER.length).trim(),
  ) as HarnessOutcome;
  const detail = [outcome.reason, JSON.stringify(outcome.state)]
    .filter(isNonEmptyString)
    .join(" — ");
  check("WKWebView typen in de verpakte wizard", outcome.ok, detail);
}

async function wizardPersistenceProof(tempRoot: string): Promise<void> {
  const conceptFile = joinPath(tempRoot, "data", CONCEPT_FILE);
  const deadline = Date.now() + SAVE_TIMEOUT_MS;
  let detail = "geen conceptbestand";
  while (Date.now() < deadline) {
    try {
      const parsed = JSON.parse(await Deno.readTextFile(conceptFile)) as {
        answers?: Record<string, unknown>;
      };
      const savedName = parsed.answers?.[QID.name];
      if (savedName === HARNESS_TEXT) {
        check("wizard-autosave via desktopbindings", true, conceptFile);
        return;
      }
      detail = `naam: ${String(savedName)}`;
    } catch {
      detail = "conceptbestand nog niet leesbaar";
    }
    await sleep(100);
  }
  check("wizard-autosave via desktopbindings", false, detail);
}

async function stopChild(child: Deno.ChildProcess): Promise<void> {
  try {
    child.kill(PROCESS_SIGNAL.terminate);
  } catch {
    return;
  }
  const stopped = await Promise.race([
    child.status.then(() => true),
    sleep(5000).then(() => false),
  ]);
  if (!stopped) {
    try {
      child.kill(PROCESS_SIGNAL.kill);
    } catch {
      void 0;
    }
    await child.status;
  }
}

async function main(): Promise<void> {
  assert(isMacOs(), "wizard:packaged vereist macOS.");
  const appPath = joinPath(ROOT, DIST_DIRECTORY, APP_BUNDLE_FILE);
  await Deno.stat(appPath);
  const sizes = await assetSizes();
  check("app-assets aanwezig in dist", hasContent([...sizes.keys()]));
  const tempRoot = await Deno.realPath(
    await Deno.makeTempDir({ prefix: "cv-wizard-packaged-" }),
  );
  console.log(`Tijdelijke testmap: ${tempRoot}`);
  const restore = await renameWizardDist();
  console.log(
    `${APP_BUNDLE_DIRECTORY} tijdelijk hernoemd; repo-afhankelijkheid uitgesloten`,
  );
  let child: Deno.ChildProcess | null = null;
  let output: ReturnType<typeof captureOutput> | null = null;
  try {
    const cloned = await cloneApp(appPath, tempRoot);
    child = new Deno.Command(
      macBundleExecutablePath(cloned, DESKTOP_BACKEND.binaryFile),
      {
        cwd: tempRoot,
        env: {
          [ENV_VAR.dataDir]: joinPath(tempRoot, "data"),
          [ENV_VAR.exportDir]: joinPath(tempRoot, "exports"),
        },
        ...pipedProcessOutput(),
      },
    ).spawn();
    const captured = captureOutput(child);
    output = captured;
    const base = await discoverBaseUrl(() => captured.text());
    check(
      "verpakte server start",
      isPresent(base),
      captured.text().slice(-300),
    );
    if (!isPresent(base)) return;
    check("wizard bereikbaar", await waitForServer(base), base);
    await wizardHttpProof(base, sizes);
    await runWebviewHarness(`${base}/`, tempRoot);
    await wizardPersistenceProof(tempRoot);
  } finally {
    if (isPresent(child)) await stopChild(child);
    if (isPresent(output)) await output.close();
    await restore();
    console.log(`${APP_BUNDLE_DIRECTORY} hersteld`);
    await Deno.remove(tempRoot, { recursive: true });
  }
  if (hasContent(failures)) {
    console.log(`Mislukt: ${joinList(failures)}`);
    Deno.exit(1);
  }
  console.log("Alle verpakte-wizardcontroles geslaagd.");
  Deno.exit(0);
}

if (import.meta.main) await main();
