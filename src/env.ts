export function readEnv(name: string): string {
  return Deno.env.get(name) ?? "";
}
