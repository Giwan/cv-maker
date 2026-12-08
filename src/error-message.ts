import { isError, isPresent } from "./guards.ts";

export function errorMessage(cause: unknown): string {
  if (isError(cause)) return cause.message;
  return isPresent(cause) ? String(cause) : "";
}
