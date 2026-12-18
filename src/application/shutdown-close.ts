import { isPresent } from "../guards.ts";
import type {
  ShutdownCloseDeps,
  ShutdownCloseResult,
} from "../types/ui/shutdown.ts";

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
  cause: unknown,
): Promise<ShutdownCloseResult> {
  if (!isPresent(deps.confirmWipe)) {
    return { closed: false, clear: false, usedFallback: false, cause };
  }
  const confirmed = deps.confirmWipe(deps.confirmQuestion);
  try {
    await deps.close(confirmed);
    return { closed: true, clear: confirmed, usedFallback: true, cause: null };
  } catch (fallbackCause) {
    return {
      closed: false,
      clear: confirmed,
      usedFallback: true,
      cause: fallbackCause,
    };
  }
}

export async function closeApplication(
  deps: ShutdownCloseDeps,
  clear: boolean,
): Promise<ShutdownCloseResult> {
  try {
    await closeRequested(deps, clear);
    return { closed: true, clear, usedFallback: false, cause: null };
  } catch (cause) {
    return await closeAfterFailure(deps, cause);
  }
}
