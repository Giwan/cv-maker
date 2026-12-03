import { SHUTDOWN_COPY } from "../constants/shutdown.ts";
import { isError, isPresent } from "../guards.ts";
import type {
  ShutdownCloseDeps,
  ShutdownCloseResult,
} from "../types/ui/shutdown.ts";

export function shutdownErrorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

async function closeRequested(
  deps: ShutdownCloseDeps,
  clear: boolean,
): Promise<void> {
  if (isPresent(deps.saveNow)) await deps.saveNow();
  if (clear) await deps.clearStoredConcept();
  await deps.close(clear);
}

async function closeAfterFailure(
  deps: ShutdownCloseDeps,
  message: string,
): Promise<ShutdownCloseResult> {
  if (!isPresent(deps.confirmWipe)) {
    return { closed: false, clear: false, usedFallback: false, error: message };
  }
  const confirmed = deps.confirmWipe(SHUTDOWN_COPY.confirmQuestion);
  try {
    await deps.close(confirmed);
    return { closed: true, clear: confirmed, usedFallback: true, error: null };
  } catch (cause) {
    return {
      closed: false,
      clear: confirmed,
      usedFallback: true,
      error: shutdownErrorMessage(cause),
    };
  }
}

export async function closeApplication(
  deps: ShutdownCloseDeps,
  clear: boolean,
): Promise<ShutdownCloseResult> {
  try {
    await closeRequested(deps, clear);
    return { closed: true, clear, usedFallback: false, error: null };
  } catch (cause) {
    return await closeAfterFailure(deps, shutdownErrorMessage(cause));
  }
}
