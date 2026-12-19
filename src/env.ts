import { orElse } from "./guards.ts";

export function readEnv(name: string): string {
  return orElse(Deno.env.get(name), "");
}
