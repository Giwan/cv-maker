import { APP_BUNDLE_FILE } from "../src/constants/app.ts";
import { ENV_VAR } from "../src/constants/environment.ts";
import {
  PROBE_ASSET_DIRECTORY,
  PROBE_HARNESS_MARKER,
  PROBE_HARNESS_TEXT,
  PROBE_PATH,
  PROBE_REDIRECT_PATH,
} from "../src/constants/probe.ts";
import { hasContent, isPresent } from "../src/guards.ts";
import { joinPath } from "../src/paths.ts";
import { isMacOs } from "../src/platform.ts";
import type { ProbeHarnessOutcome } from "../src/types/probe-harness.ts";

const ROOT = new URL("../", import.meta.url).pathname;
const BACKEND_BINARY = joinPath("Contents", "MacOS", "laufey_webview");
const HIDDEN_SUFFIX = ".hidden-for-proof";
const BOOT_TIMEOUT_MS = 20000;
const HARNESS_TIMEOUT_MS = 300000;
const SAVE_TIMEOUT_MS = 5000;
const TYPE_HTML = "text/html";
const TYPE_JAVASCRIPT = "text/javascript";
const IMMUTABLE = "immutable";
const REDIRECT_STATUS = 308;
const ASSET_PATTERN = /"\.\/(assets\/[^"]+\.js)"/;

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
  const clone = await new Deno.Command("cp", {
    args: ["-cR", appPath, target],
  }).output();
  if (!clone.success) {
    const copy = await new Deno.Command("cp", {
      args: ["-R", appPath, target],
    }).output();
    if (!copy.success) {
      throw new Error("Klonen van de applicatie mislukt.");
    }
  }
  return joinPath(target, APP_BUNDLE_FILE);
}

async function renameProbeDist(): Promise<() => Promise<void>> {
  const original = joinPath(ROOT, PROBE_ASSET_DIRECTORY);
  const hidden = original + HIDDEN_SUFFIX;
  await Deno.rename(original, hidden);
  return async () => {
    await Deno.rename(hidden, original);
  };
}

async function assetSizes(): Promise<Map<string, number>> {
  const sizes = new Map<string, number>();
  const assetsDir = joinPath(ROOT, PROBE_ASSET_DIRECTORY, "assets");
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

async function probeHttpProof(
  base: string,
  sizes: Map<string, number>,
): Promise<void> {
  const wizard = await fetch(base + "/");
  check("wizard 200", wizard.ok, String(wizard.status));
  check(
    "wizard content-type",
    (wizard.headers.get("content-type") ?? "").includes(TYPE_HTML),
  );
  await wizard.body?.cancel();

  const redirect = await fetch(base + PROBE_REDIRECT_PATH, {
    redirect: "manual",
  });
  check(
    "probe redirect 308",
    redirect.status === REDIRECT_STATUS,
    String(redirect.status),
  );
  await redirect.body?.cancel();

  const html = await fetch(base + PROBE_PATH);
  check("probe html 200", html.ok, String(html.status));
  check(
    "probe html content-type",
    (html.headers.get("content-type") ?? "").includes(TYPE_HTML),
  );
  check(
    "probe html no-store",
    (html.headers.get("cache-control") ?? "").includes("no-store"),
  );
  const body = await html.text();
  const match = body.match(ASSET_PATTERN);
  check(
    "probe html verwijst naar hashed asset",
    isPresent(match),
    body.slice(0, 120),
  );
  if (!match) return;

  const asset = await fetch(base + PROBE_PATH + match[1]);
  check("hashed asset 200", asset.ok, String(asset.status));
  check(
    "hashed asset content-type",
    (asset.headers.get("content-type") ?? "").includes(TYPE_JAVASCRIPT),
  );
  check(
    "hashed asset immutable cache",
    (asset.headers.get("cache-control") ?? "").includes(IMMUTABLE),
  );
  const bytes = new Uint8Array(await asset.arrayBuffer());
  const name = match[1].split("/").pop() ?? "";
  const expected = sizes.get(name);
  check(
    "hashed asset bytegrootte",
    isPresent(expected) && bytes.byteLength === expected,
    `${bytes.byteLength} vs ${expected ?? "onbekend"}`,
  );
}

function harnessEnvironment(
  url: string,
  harnessOutputRoot: string,
): Record<string, string> {
  return {
    [ENV_VAR.probeHarnessUrl]: url,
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
      "desktop",
      "--hmr",
      "--allow-read",
      "--allow-write",
      "--allow-env",
      "--output",
      joinPath(harnessOutputRoot, "probe-harness"),
      joinPath("scripts", "probe-webview-harness.ts"),
    ],
    cwd: ROOT,
    env: harnessEnvironment(url, harnessOutputRoot),
    stdout: "piped",
    stderr: "piped",
  }).spawn();
  const result = await Promise.race([
    child.output(),
    sleep(HARNESS_TIMEOUT_MS).then(() => null),
  ]);
  if (!isPresent(result)) {
    try {
      child.kill("SIGKILL");
    } catch {
      void 0;
    }
    check("webview-harness binnen timeout", false);
    return;
  }
  const out = new TextDecoder().decode(result.stdout);
  const err = new TextDecoder().decode(result.stderr);
  const line = out.split("\n").find((part) =>
    part.includes(PROBE_HARNESS_MARKER)
  );
  if (!isPresent(line)) {
    console.log(err.slice(-800));
    check("webview-harness markeerregel", false, out.slice(-200));
    return;
  }
  const outcome = JSON.parse(
    line.slice(line.indexOf(PROBE_HARNESS_MARKER) + PROBE_HARNESS_MARKER.length)
      .trim(),
  ) as ProbeHarnessOutcome;
  const detail = [outcome.reason, JSON.stringify(outcome.state)]
    .filter((part) => typeof part === "string" && hasContent(part))
    .join(" — ");
  check("WKWebView typen in verpakte probe", outcome.ok, detail);
}

async function probePersistenceProof(tempRoot: string): Promise<void> {
  const conceptFile = joinPath(tempRoot, "data", ".concept.json");
  const deadline = Date.now() + SAVE_TIMEOUT_MS;
  let detail = "geen conceptbestand";
  while (Date.now() < deadline) {
    try {
      const parsed = JSON.parse(await Deno.readTextFile(conceptFile)) as {
        answers?: Record<string, unknown>;
      };
      const savedName = parsed.answers?.["basics.name"];
      if (savedName === PROBE_HARNESS_TEXT) {
        check("probe-autosave via desktopbindings", true, conceptFile);
        return;
      }
      detail = `naam: ${String(savedName)}`;
    } catch {
      detail = "conceptbestand nog niet leesbaar";
    }
    await sleep(100);
  }
  check("probe-autosave via desktopbindings", false, detail);
}

async function stopChild(child: Deno.ChildProcess): Promise<void> {
  try {
    child.kill("SIGTERM");
  } catch {
    return;
  }
  const stopped = await Promise.race([
    child.status.then(() => true),
    sleep(5000).then(() => false),
  ]);
  if (!stopped) {
    try {
      child.kill("SIGKILL");
    } catch {
      void 0;
    }
    await child.status;
  }
}

async function main(): Promise<void> {
  if (!isMacOs()) throw new Error("probe:packaged vereist macOS.");
  const appPath = joinPath(ROOT, "dist", APP_BUNDLE_FILE);
  await Deno.stat(appPath);
  const sizes = await assetSizes();
  check("probe-assets aanwezig in dist", hasContent([...sizes.keys()]));
  const tempRoot = await Deno.realPath(
    await Deno.makeTempDir({ prefix: "cv-probe-packaged-" }),
  );
  console.log(`Tijdelijke testmap: ${tempRoot}`);
  const restore = await renameProbeDist();
  console.log(
    "dist/web-probe tijdelijk hernoemd; repo-afhankelijkheid uitgesloten",
  );
  let child: Deno.ChildProcess | null = null;
  let output: ReturnType<typeof captureOutput> | null = null;
  try {
    const cloned = await cloneApp(appPath, tempRoot);
    child = new Deno.Command(joinPath(cloned, BACKEND_BINARY), {
      cwd: tempRoot,
      env: {
        [ENV_VAR.uiProbe]: "1",
        [ENV_VAR.dataDir]: joinPath(tempRoot, "data"),
        [ENV_VAR.exportDir]: joinPath(tempRoot, "exports"),
      },
      stdout: "piped",
      stderr: "piped",
    }).spawn();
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
    await probeHttpProof(base, sizes);
    await runWebviewHarness(`${base}${PROBE_PATH}`, tempRoot);
    await probePersistenceProof(tempRoot);
  } finally {
    if (isPresent(child)) await stopChild(child);
    if (isPresent(output)) await output.close();
    await restore();
    console.log("dist/web-probe hersteld");
    await Deno.remove(tempRoot, { recursive: true });
  }
  if (hasContent(failures)) {
    console.log(`Mislukt: ${failures.join(", ")}`);
    Deno.exit(1);
  }
  console.log("Alle verpakte-probecontroles geslaagd.");
  Deno.exit(0);
}

if (import.meta.main) await main();
