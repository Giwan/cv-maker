import { isPresent } from "../../guards.ts";
import type { CloseAppBinding, ShutdownPort } from "../../types/ui/shutdown.ts";
import { codecBinding } from "./binding-codec.ts";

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
  const closeWithCodec = codecBinding(closeApp);
  return {
    close: async (clear) => {
      await closeWithCodec({ clear });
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
