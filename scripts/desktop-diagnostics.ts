import { DIST_DIRECTORY } from "../src/constants/artifacts.ts";
import {
  APP_BUNDLE_FILE,
  APP_IDENTIFIER,
  APP_NAME,
  TESTED_DENO_VERSION,
} from "../src/constants/app.ts";
import { DESKTOP_CHECK, DIAGNOSTIC_STATUS } from "../src/constants/desktop.ts";
import {
  assert,
  hasContent,
  isRecord,
  isString,
  orElse,
} from "../src/guards.ts";
import { macBundleExecutablePath } from "../src/app-bundle-paths.ts";
import { joinPath } from "../src/paths.ts";
import { decodeProcessOutput, pipedProcessOutput } from "../src/process-io.ts";
import type {
  ApplicationSnapshot,
  BundleSnapshot,
  DesktopSnapshot,
  Diagnostic,
} from "../src/types/desktop-diagnostics.d.ts";
import { projectRoot } from "./laufey-dev-backend.ts";
import { splitLines } from "../src/text-lines.ts";

const BUNDLE_FIELDS = [
  "path",
  "realPath",
  "displayName",
  "name",
  "identifier",
  "executableName",
  "plistDisplayName",
] as const;

function isBundle(value: unknown): value is BundleSnapshot {
  return isRecord(value) &&
    BUNDLE_FIELDS.every((key) => isString(value[key]));
}

function isApplication(value: unknown): value is ApplicationSnapshot {
  return isBundle(value) && isRecord(value) &&
    Number.isSafeInteger(value.pid) && Number(value.pid) > 0 &&
    isString(value.executablePath) &&
    isString(value.processName) &&
    Number.isSafeInteger(value.windowCount) && Number(value.windowCount) >= 0;
}

function isSnapshotData(data: unknown): data is DesktopSnapshot {
  return isRecord(data) && Array.isArray(data.bundles) &&
    Array.isArray(data.applications) && data.bundles.every(isBundle) &&
    data.applications.every(isApplication);
}

export function parseSnapshot(text: string): DesktopSnapshot {
  const data: unknown = JSON.parse(text);
  assert(
    isSnapshotData(data),
    "Ongeldig inspectierapport: bundel- of procesvelden ontbreken.",
  );
  return { bundles: data.bundles, applications: data.applications };
}

export function compare(
  label: string,
  actual: string,
  expected: string,
): Diagnostic {
  return {
    label,
    actual,
    expected,
    status: actual === expected
      ? DIAGNOSTIC_STATUS.pass
      : DIAGNOSTIC_STATUS.fail,
  };
}

export function evaluateBundle(
  bundle: BundleSnapshot,
  expectedPath: string,
  executableName = APP_NAME,
): Diagnostic[] {
  return [
    compare("Geregistreerd bundelpad", bundle.path, expectedPath),
    compare("Fysiek bundelpad", bundle.realPath, expectedPath),
    compare("Bestandsweergavenaam", bundle.displayName, APP_NAME),
    compare("CFBundleName", bundle.name, APP_NAME),
    compare("Bundle-id", bundle.identifier, APP_IDENTIFIER),
    compare("Executable in plist", bundle.executableName, executableName),
    compare(
      "Plist-weergavenaam",
      bundle.plistDisplayName || bundle.name,
      APP_NAME,
    ),
  ];
}

export function evaluateApplication(
  app: ApplicationSnapshot,
  expectedPath: string,
  executableName = APP_NAME,
): Diagnostic[] {
  return [
    ...evaluateBundle(app, expectedPath, executableName),
    compare("Procesweergavenaam", app.processName, APP_NAME),
    compare(
      "Executablepad",
      app.executablePath,
      macBundleExecutablePath(expectedPath, executableName),
    ),
  ];
}

export function hasDesktopWindow(app: ApplicationSnapshot): boolean {
  return app.windowCount > 0;
}

export function evaluateApplications(
  apps: ApplicationSnapshot[],
  expectedPath: string,
): Diagnostic[] {
  if (!hasContent(apps)) {
    return [{
      label: "Draaiende app",
      status: DIAGNOSTIC_STATUS.skipped,
      actual: "Geen projectinstantie gevonden; start deno task dev.",
      expected: "Minstens één controleerbare projectinstantie",
    }];
  }
  return apps.flatMap((app) =>
    evaluateApplication(app, expectedPath).map((row) => ({
      ...row,
      label: `PID ${app.pid}: ${row.label}`,
    }))
  );
}

export function configDiagnostics(value: unknown): Diagnostic[] {
  const desktop = isRecord(value) && isRecord(value.desktop)
    ? value.desktop
    : {};
  const app = isRecord(desktop.app) ? desktop.app : {};
  const output = isRecord(desktop.output) ? desktop.output : {};
  return [
    compare("Configuratienaam", String(orElse(app.name, "")), APP_NAME),
    compare(
      "Configuratie-id",
      String(orElse(app.identifier, "")),
      APP_IDENTIFIER,
    ),
    compare(
      "macOS-output",
      String(orElse(output.macos, "")),
      `./dist/${APP_NAME}`,
    ),
    compare(
      "Windows-output",
      String(orElse(output.windows, "")),
      `./dist/${APP_NAME}`,
    ),
  ];
}

export function versionDiagnostic(version = Deno.version.deno): Diagnostic {
  const result = compare("Geteste Deno-versie", version, TESTED_DENO_VERSION);
  return result.status === DIAGNOSTIC_STATUS.pass ? result : {
    ...result,
    status: DIAGNOSTIC_STATUS.warning,
  };
}

export function diagnosticsPassed(rows: Diagnostic[]): boolean {
  return rows.every((row) =>
    row.status === DIAGNOSTIC_STATUS.pass ||
    row.status === DIAGNOSTIC_STATUS.warning
  );
}

export function printDiagnostics(rows: Diagnostic[]): void {
  for (const row of rows) {
    console.log(
      `[${row.status}] ${row.label}\n  verwacht: ${row.expected}\n  werkelijk: ${row.actual}`,
    );
  }
}

export async function inspectDesktop(
  root: string,
  bundles: string[] = [],
): Promise<DesktopSnapshot> {
  let output: Deno.CommandOutput;
  try {
    output = await new Deno.Command("/usr/bin/swift", {
      args: [
        joinPath(projectRoot(), "scripts", "desktop-inspect.swift"),
        root,
        ...bundles,
      ],
      signal: AbortSignal.timeout(DESKTOP_CHECK.toolTimeoutMs),
      ...pipedProcessOutput(),
    }).output();
  } catch (error) {
    throw new Error(
      "macOS-inspectie mislukt of duurde te lang. Controleer Swift/Xcode Command Line Tools.",
      { cause: error },
    );
  }
  assert(
    output.success,
    `Swift-inspectie mislukt. Controleer Xcode Command Line Tools:\n${
      decodeProcessOutput(output.stderr)
    }`,
  );
  return parseSnapshot(decodeProcessOutput(output.stdout));
}

export function parseOwnedProcessIds(text: string, root: string): number[] {
  return splitLines(text).flatMap((line) => {
    const match = /^\s*(\d+)\s+(.+)$/.exec(line);
    return match && match[2].startsWith(`${root}/`) ? [Number(match[1])] : [];
  });
}

export async function ownedProcessIds(root: string): Promise<number[]> {
  const output = await new Deno.Command("/bin/ps", {
    args: ["-axww", "-o", "pid=,comm="],
    signal: AbortSignal.timeout(DESKTOP_CHECK.toolTimeoutMs),
    ...pipedProcessOutput(),
  }).output();
  assert(
    output.success,
    "Procescontrole mislukt; tijdelijke bestanden blijven behouden.",
  );
  return parseOwnedProcessIds(decodeProcessOutput(output.stdout), root);
}

export function productionAppPath(root: string): string {
  return joinPath(root, DIST_DIRECTORY, APP_BUNDLE_FILE);
}
