/**
 * Paden per besturingssysteem. Geen hardgecodeerde paden: de app-datamap en de
 * exportmap worden bij het starten bepaald.
 *
 * `CV_MAKER_DATA_DIR` en `CV_MAKER_EXPORT_DIR` overschrijven de standaardpaden.
 * Dat is bedoeld voor tests en voor `deno task dev:web`, niet voor de app.
 */

export function joinPath(...parts: string[]): string {
  const separator = Deno.build.os === "windows" ? "\\" : "/";
  return parts
    .filter((part) => part !== "")
    .map((part, index) => {
      if (index === 0) return part.replace(/[\\/]+$/, "");
      return part.replace(/^[\\/]+|[\\/]+$/g, "");
    })
    .join(separator);
}

export function dirOf(path: string): string {
  const separator = Deno.build.os === "windows" ? "\\" : "/";
  const index = path.lastIndexOf(separator);
  return index <= 0 ? "." : path.slice(0, index);
}

function homeDir(): string {
  return Deno.env.get("HOME") ?? Deno.env.get("USERPROFILE") ?? "";
}

export function appDataDir(): string {
  const override = Deno.env.get("CV_MAKER_DATA_DIR");
  if (override) return override;
  if (Deno.build.os === "darwin") {
    return joinPath(homeDir(), "Library", "Application Support", "CV-maker");
  }
  if (Deno.build.os === "windows") {
    const appData = Deno.env.get("APPDATA") ??
      joinPath(homeDir(), "AppData", "Roaming");
    return joinPath(appData, "CV-maker");
  }
  const xdg = Deno.env.get("XDG_DATA_HOME") ??
    joinPath(homeDir(), ".local", "share");
  return joinPath(xdg, "cv-maker");
}

export function exportDir(): string {
  const override = Deno.env.get("CV_MAKER_EXPORT_DIR");
  if (override) return override;
  return joinPath(homeDir(), "Documents", "CV-exports");
}

export function conceptPath(): string {
  return joinPath(appDataDir(), ".concept.json");
}

export function questionsPath(): string {
  return joinPath(appDataDir(), "cv-vragen.json");
}

export function photoPath(name: string): string {
  return joinPath(appDataDir(), name);
}
