export function desktopArgs(output?: string, flags: string[] = []): string[] {
  return [
    "desktop",
    "--hmr",
    "--allow-read",
    "--allow-write",
    "--allow-env",
    "--include",
    "src/ui",
    ...(output ? ["--output", output] : []),
    ...flags,
    "main.ts",
  ];
}
