import { isPresent } from "../../guards.ts";
import type { CloseAppBinding, ShutdownPort } from "../../types/ui/shutdown.ts";

function installedCloseBinding(): CloseAppBinding | null {
  const candidate = (globalThis as {
    bindings?: { closeApp?: CloseAppBinding };
  }).bindings;
  return isPresent(candidate?.closeApp) ? candidate.closeApp : null;
}

export function createBindingsShutdownPort(
  closeApp: CloseAppBinding | null = installedCloseBinding(),
): ShutdownPort | null {
  if (!isPresent(closeApp)) return null;
  return {
    close: async (clear) => {
      await closeApp({ clear });
    },
  };
}

export function nativeConfirmWipe(): ((question: string) => boolean) | null {
  const confirm = (globalThis as {
    confirm?: (question: string) => boolean;
  }).confirm;
  return typeof confirm === "function"
    ? (question) => confirm.call(globalThis, question)
    : null;
}
