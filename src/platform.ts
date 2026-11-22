export function isWindows(): boolean {
  return Deno.build.os === "windows";
}

export function isMacOs(): boolean {
  return Deno.build.os === "darwin";
}

export function pathSeparator(): string {
  return isWindows() ? "\\" : "/";
}
