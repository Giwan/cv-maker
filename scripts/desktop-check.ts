import { APP_NAME, DESKTOP_BACKEND } from "../src/constants/app.ts";
import { DESKTOP_CHECK } from "../src/constants/desktop.ts";
import { ENV_VAR } from "../src/constants/environment.ts";
import { hasContent } from "../src/guards.ts";
import { joinPath } from "../src/paths.ts";
import { isMacOs } from "../src/platform.ts";
import {
  configDiagnostics,
  diagnosticsPassed,
  evaluateApplications,
  hasDesktopWindow,
  inspectDesktop,
  ownedProcessIds,
  printDiagnostics,
  versionDiagnostic,
} from "./desktop-diagnostics.ts";
import { desktopArgs } from "./desktop-launch.ts";
import {
  denoCacheDir,
  developmentAppPath,
  findCachedWebviewApp,
  launcherScript,
  prepareLaufeyDevDir,
  projectRoot,
} from "./laufey-dev-backend.ts";
import type { ApplicationSnapshot } from "../src/types/desktop-diagnostics.d.ts";

const abort = new AbortController();
const stop = () => abort.abort(new Error("Desktopcontrole onderbroken."));
const signals: Deno.Signal[] = isMacOs() ? ["SIGINT", "SIGTERM"] : [];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function testEnvironment(root: string): Record<string, string> {
  return {
    LAUFEY_DEV_DIR: root,
    [ENV_VAR.denoDir]: joinPath(root, "cache"),
    [ENV_VAR.dataDir]: joinPath(root, "data"),
    [ENV_VAR.exportDir]: joinPath(root, "exports"),
    [ENV_VAR.selftest]: "",
    [ENV_VAR.serveAddress]: "tcp:127.0.0.1:0",
  };
}

export async function waitForApplication(
  root: string,
  timeoutMs: number = DESKTOP_CHECK.timeoutMs,
): Promise<ApplicationSnapshot[]> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    abort.signal.throwIfAborted();
    const snapshot = await inspectDesktop(root);
    abort.signal.throwIfAborted();
    if (
      hasContent(snapshot.applications) &&
      snapshot.applications.every(hasDesktopWindow)
    ) {
      return snapshot.applications;
    }
    await sleep(DESKTOP_CHECK.pollMs);
  }
  throw new Error("Geen testinstantie geregistreerd binnen de opstarttimeout.");
}

function signalChild(child: Deno.ChildProcess, signal: Deno.Signal): void {
  try {
    child.kill(signal);
  } catch (error) {
    if (
      !(error instanceof Deno.errors.NotFound) && !(error instanceof TypeError)
    ) throw error;
  }
}

async function stopChild(child: Deno.ChildProcess): Promise<void> {
  signalChild(child, "SIGTERM");
  const stopped = await Promise.race([
    child.status.then(() => true),
    sleep(DESKTOP_CHECK.stopTimeoutMs).then(() => false),
  ]);
  if (!stopped) {
    signalChild(child, "SIGKILL");
    await child.status;
  }
}

async function stopOwnedProcesses(root: string): Promise<void> {
  const deadline = Date.now() + DESKTOP_CHECK.stopTimeoutMs;
  while (Date.now() < deadline) {
    const pids = await ownedProcessIds(root);
    if (!hasContent(pids)) return;
    for (const pid of pids) {
      try {
        Deno.kill(pid, "SIGTERM");
      } catch (error) {
        if (!(error instanceof Deno.errors.NotFound)) throw error;
      }
    }
    await sleep(DESKTOP_CHECK.pollMs);
  }
  throw new Error(
    `Testproces bleef actief; tijdelijke bestanden bewaard: ${root}`,
  );
}

async function copyCachedDirectory(
  source: string,
  target: string,
): Promise<void> {
  const clone = await new Deno.Command("cp", { args: ["-cR", source, target] })
    .output();
  if (clone.success) return;
  try {
    await Deno.remove(target, { recursive: true });
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
  const copy = await new Deno.Command("cp", { args: ["-R", source, target] })
    .output();
  if (!copy.success) {
    throw new Error(
      `Dependency-cache kopiëren mislukt: ${
        new TextDecoder().decode(copy.stderr)
      }`,
    );
  }
}

async function seedDependencyCache(root: string): Promise<void> {
  const cache = joinPath(root, "cache");
  await Deno.mkdir(cache);
  const existing = await denoCacheDir();
  for (const name of ["npm", "remote", "dl"]) {
    const source = joinPath(existing, name);
    try {
      await Deno.stat(source);
    } catch (error) {
      if (error instanceof Deno.errors.NotFound) continue;
      throw error;
    }
    await copyCachedDirectory(source, joinPath(cache, name));
  }
}

async function prepareTestBackend(root: string, source: string): Promise<void> {
  await prepareLaufeyDevDir(root, source);
  if (!Deno.args.includes(DESKTOP_CHECK.negativeFlag)) return;
  const launcher = joinPath(
    developmentAppPath(root),
    "Contents",
    "MacOS",
    DESKTOP_BACKEND.binaryFile,
  );
  await Deno.writeTextFile(launcher, launcherScript().replace("pwd -P", "pwd"));
}

async function runIsolatedCheck(
  root: string,
  source: string,
): Promise<boolean> {
  await prepareTestBackend(root, source);
  await seedDependencyCache(root);
  abort.signal.throwIfAborted();
  const child = new Deno.Command(Deno.execPath(), {
    args: desktopArgs(joinPath(root, "output", APP_NAME), ["--cached-only"]),
    cwd: projectRoot(),
    env: testEnvironment(root),
    stdout: "inherit",
    stderr: "inherit",
  }).spawn();
  void child.status.then((status) =>
    abort.abort(
      new Error(
        `Deno-desktop stopte vóór afronding (exitcode ${status.code}). Controleer de compileruitvoer en voer zo nodig eerst deno task dev uit.`,
      ),
    )
  );
  try {
    const apps = await waitForApplication(root);
    const rows = evaluateApplications(apps, developmentAppPath(root));
    printDiagnostics(rows);
    return diagnosticsPassed(rows);
  } finally {
    await stopChild(child);
  }
}

async function checkDesktop(): Promise<boolean> {
  if (!isMacOs()) {
    throw new Error("desktop:check vereist macOS met een grafische sessie.");
  }
  const config = JSON.parse(
    await Deno.readTextFile(new URL("../deno.json", import.meta.url)),
  );
  const rows = [...configDiagnostics(config), versionDiagnostic()];
  printDiagnostics(rows);
  if (!diagnosticsPassed(rows)) return false;
  await inspectDesktop(projectRoot());
  const source = await findCachedWebviewApp();
  if (!source) {
    throw new Error(
      "Backend niet gecachet. Voer eerst deno task dev uit; deze controle bouwt of downloadt niet als voorbereiding.",
    );
  }
  console.log(`Gekozen backendbron: ${source}`);
  const root = await Deno.realPath(
    await Deno.makeTempDir({ prefix: "cv-desktop-check-" }),
  );
  console.log(`Tijdelijke testmap: ${root}`);
  try {
    await Deno.mkdir(joinPath(root, "output"));
    return await runIsolatedCheck(root, source);
  } finally {
    await stopOwnedProcesses(root);
    await Deno.remove(root, { recursive: true });
  }
}

async function main(): Promise<void> {
  for (const signal of signals) Deno.addSignalListener(signal, stop);
  let success = false;
  try {
    success = await checkDesktop();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
  } finally {
    for (const signal of signals) Deno.removeSignalListener(signal, stop);
  }
  console.log(
    "Cmd+Tab, Dock en applicatiemenu blijven handmatige acceptatiechecks.",
  );
  Deno.exit(success ? 0 : 1);
}

if (import.meta.main) await main();
