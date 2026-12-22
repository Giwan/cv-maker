import { isPresent } from "../guards.ts";
import type { AppSession } from "../types/ui/wizard.ts";

export async function clearPersistedConcept(
  session: AppSession,
): Promise<void> {
  session.saveCoordinator?.cancelPending();
  if (isPresent(session.browserStorage)) {
    await session.browserStorage.clearActiveStoredDraft();
    return;
  }
  await session.startPort?.clearConcept();
}
