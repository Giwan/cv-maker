export const COMMAND_IO = {
  inherit: "inherit",
  piped: "piped",
} as const;

export const DESKTOP_COMMAND = "desktop";

export const DESKTOP_PERMISSION_ARGS = [
  "--allow-read",
  "--allow-write",
  "--allow-env",
] as const;

export const PROCESS_SIGNAL = {
  interrupt: "SIGINT",
  terminate: "SIGTERM",
  kill: "SIGKILL",
} as const;

export const CLI_FLAG = {
  cachedOnly: "--cached-only",
  hmr: "--hmr",
  include: "--include",
  input: "--input",
  json: "--json",
  output: "--output",
  version: "--version",
} as const;

export const POWERSHELL_COMMAND = "powershell.exe";

export const POWERSHELL_FLAG = {
  command: "-Command",
  noProfile: "-NoProfile",
  nonInteractive: "-NonInteractive",
  sta: "-Sta",
} as const;
