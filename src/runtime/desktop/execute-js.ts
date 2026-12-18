import { isRecord } from "../../guards.ts";
import type { JsExecutionEnvelope } from "../../types/desktop.ts";

export function isJsExecutionEnvelope(
  result: unknown,
): result is JsExecutionEnvelope {
  return isRecord(result) && typeof result.ok === "boolean";
}

export function unwrappedExecutionResult(result: unknown): unknown {
  if (!isJsExecutionEnvelope(result)) return result;
  return result.ok ? result.value : null;
}
