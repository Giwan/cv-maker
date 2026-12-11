import { DENO_CONFIG_FILE } from "../src/constants/files.ts";
import { DESKTOP_BACKEND } from "../src/constants/app.ts";
import { DIAGNOSTIC_STATUS } from "../src/constants/desktop.ts";
import { isMacOs } from "../src/platform.ts";
import { hasContent } from "../src/guards.ts";
import { joinPath } from "../src/paths.ts";
import {
  configDiagnostics,
  diagnosticsPassed,
  evaluateApplication,
  evaluateBundle,
  inspectDesktop,
  printDiagnostics,
  productionAppPath,
  versionDiagnostic,
} from "./desktop-diagnostics.ts";
import {
  developmentAppPath,
  findCachedWebviewApp,
  projectRoot,
} from "./laufey-dev-backend.ts";
import type {
  ApplicationSnapshot,
  DesktopSnapshot,
} from "../src/types/desktop-diagnostics.d.ts";

function inspectProjectApplication(app: ApplicationSnapshot, root: string) {
  const production = productionAppPath(root);
  const dev = developmentAppPath(
    joinPath(root, DESKTOP_BACKEND.developmentDirectory),
  );
  const isProduction = app.realPath === production;
  return evaluateApplication(
    app,
    isProduction ? production : dev,
    isProduction ? DESKTOP_BACKEND.binaryFile : undefined,
  ).map((row) => ({ ...row, label: `PID ${app.pid}: ${row.label}` }));
}

function inspectProjectBundles(snapshot: DesktopSnapshot, root: string) {
  const production = productionAppPath(root);
  return snapshot.bundles.flatMap((bundle) =>
    evaluateBundle(
      bundle,
      bundle.path,
      bundle.path === production ? DESKTOP_BACKEND.binaryFile : undefined,
    ).map((row) => ({ ...row, label: `${bundle.path}: ${row.label}` }))
  );
}

async function diagnoseNative(root: string): Promise<boolean> {
  const source = await findCachedWebviewApp();
  console.log(
    `Backendbron voor een volgende voorbereiding: ${
      source ?? "niet gecachet; voer eerst deno task dev uit"
    }`,
  );
  const paths = [
    developmentAppPath(joinPath(root, DESKTOP_BACKEND.developmentDirectory)),
    productionAppPath(root),
  ];
  const snapshot = await inspectDesktop(root, paths);
  for (const path of paths) {
    if (!snapshot.bundles.some((bundle) => bundle.path === path)) {
      console.log(`[${DIAGNOSTIC_STATUS.skipped}] Bundel ontbreekt: ${path}`);
    }
  }
  const rows = [
    ...inspectProjectBundles(snapshot, root),
    ...snapshot.applications.flatMap((app) =>
      inspectProjectApplication(app, root)
    ),
  ];
  printDiagnostics(rows);
  if (!hasContent(snapshot.applications)) {
    console.log(
      `[${DIAGNOSTIC_STATUS.skipped}] Geen projectinstantie gevonden. Start deno task dev en herhaal desktop:doctor.`,
    );
    return false;
  }
  return diagnosticsPassed(rows);
}

async function diagnose(): Promise<boolean> {
  const root = await Deno.realPath(projectRoot());
  const config = JSON.parse(
    await Deno.readTextFile(joinPath(root, DENO_CONFIG_FILE)),
  );
  const rows = [...configDiagnostics(config), versionDiagnostic()];
  printDiagnostics(rows);
  if (!isMacOs()) {
    console.log(
      `[${DIAGNOSTIC_STATUS.skipped}] Native desktopinspectie vereist macOS.`,
    );
    return false;
  }
  const nativePassed = await diagnoseNative(root);
  return diagnosticsPassed(rows) && nativePassed;
}

let success = false;
try {
  success = await diagnose();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
}
console.log(
  "Cmd+Tab, Dock-icoon en applicatiemenu: handmatig controleren; metadata is geen visuele acceptatie.",
);
Deno.exit(success ? 0 : 1);
