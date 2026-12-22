import { useEffect, useRef, useState } from "preact/hooks";
import { closeApplication } from "../application/shutdown-close.ts";
import { SCREEN } from "../constants/screens.ts";
import { CV_SHUTDOWN_GLOBAL } from "../constants/shutdown.ts";
import { isPresent, orUndefined } from "../guards.ts";
import { errorText } from "../locales.ts";
import { nativeConfirmWipe } from "../runtime/desktop/bindings-shutdown-port.ts";
import type { WizardScreen } from "../types/ui/screens.ts";
import type {
  WizardShutdown,
  WizardShutdownOptions,
} from "../types/ui/wizard-shutdown.ts";
import { clearPersistedConcept } from "./clear-persisted-concept.ts";
import { useStrings } from "./locale-context.ts";
import { useMounted } from "./use-mounted.ts";

export function useShutdown(
  options: WizardShutdownOptions,
): WizardShutdown {
  const { session, setScreen } = options;
  const strings = useStrings();
  const [error, setError] = useState<string | null>(null);
  const returnScreen = useRef<WizardScreen>(SCREEN.start);
  const mounted = useMounted();

  useEffect(() => {
    if (!isPresent(session.shutdownPort)) return;
    const target = globalThis as Record<string, unknown>;
    target[CV_SHUTDOWN_GLOBAL] = () => {
      setError(null);
      setScreen((current: WizardScreen) => {
        if (current !== SCREEN.shutdown) returnScreen.current = current;
        return SCREEN.shutdown;
      });
    };
    return () => {
      delete target[CV_SHUTDOWN_GLOBAL];
    };
  }, [session, setScreen]);

  async function closeWith(clear: boolean): Promise<void> {
    const port = session.shutdownPort;
    if (!isPresent(port)) return;
    setError(null);
    const result = await closeApplication({
      close: (wipe) => port.close(wipe),
      clearStoredConcept: () => clearPersistedConcept(session),
      saveNow: session.saveCoordinator?.saveNow,
      confirmWipe: orUndefined(nativeConfirmWipe()),
      confirmQuestion: strings.shutdown.confirmQuestion,
    }, clear);
    if (!result.closed && mounted.current) {
      setError(strings.shutdown.failedText(errorText(result.cause, strings)));
    }
  }

  function backFromShutdown(): void {
    setError(null);
    setScreen(returnScreen.current);
  }

  return { error, closeWith, backFromShutdown };
}
