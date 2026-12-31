import { codedError } from "./coded-error.ts";
import { ENV_VAR } from "./constants/environment.ts";
import { UI_ERROR } from "./constants/errors.ts";
import { CONCEPT_FILE } from "./constants/files.ts";
import { readEnv } from "./env.ts";
import { assert, hasContent } from "./guards.ts";
import { isSafePhotoFileName } from "./media.ts";
import { isMacOs, isWindows, pathSeparator } from "./platform.ts";

export function joinPath(...parts: string[]): string {
  const separator = pathSeparator();
  return parts
    .filter(hasContent)
    .map((part, index) => {
      if (index === 0) return part.replace(/[\\/]+$/, "");
      return part.replace(/^[\\/]+|[\\/]+$/g, "");
    })
    .join(separator);
}

export function dirOf(path: string): string {
  const index = path.lastIndexOf(pathSeparator());
  return index <= 0 ? "." : path.slice(0, index);
}

export function fileNameOf(path: string): string {
  const index = path.lastIndexOf(pathSeparator());
  return index < 0 ? path : path.slice(index + 1);
}

function homeDirFrom(read: (name: string) => string): string {
  return read(ENV_VAR.home) || read(ENV_VAR.userProfile);
}

function homeDir(): string {
  return homeDirFrom(readEnv);
}

export function appDataDirFor(
  macOs: boolean,
  windows: boolean,
  read: (name: string) => string,
): string {
  const override = read(ENV_VAR.dataDir);
  if (override) return override;
  if (macOs) {
    return joinPath(
      homeDirFrom(read),
      "Library",
      "Application Support",
      "CV-maker",
    );
  }
  if (windows) {
    const appData = read(ENV_VAR.appData) ||
      joinPath(homeDirFrom(read), "AppData", "Roaming");
    return joinPath(appData, "CV-maker");
  }
  const xdg = read(ENV_VAR.xdgDataHome) ||
    joinPath(homeDirFrom(read), ".local", "share");
  return joinPath(xdg, "cv-maker");
}

export function appDataDir(): string {
  return appDataDirFor(isMacOs(), isWindows(), readEnv);
}

export function downloadsDir(): string {
  return joinPath(homeDir(), "Downloads");
}

export function exportDir(): string {
  const override = readEnv(ENV_VAR.exportDir);
  if (override) return override;
  return joinPath(homeDir(), "Documents", "CV-exports");
}

export function conceptPath(): string {
  return joinPath(appDataDir(), CONCEPT_FILE);
}

export function questionsPath(): string {
  return joinPath(appDataDir(), "cv-vragen.json");
}

export function photoPath(name: string): string {
  assert(isSafePhotoFileName(name), codedError(UI_ERROR.invalidConcept));
  return joinPath(appDataDir(), name);
}

export function hasPathTraversal(path: string): boolean {
  return path.split(/[\\/]/).includes("..");
}
