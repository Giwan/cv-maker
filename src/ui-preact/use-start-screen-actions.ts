import { useState } from "preact/hooks";
import { isPresent } from "../guards.ts";
import { errorText } from "../locales.ts";
import type {
  StartScreenActions,
  StartScreenActionsOptions,
} from "../types/ui/start.ts";
import { useStrings } from "./locale-context.ts";

export function useStartScreenActions(
  options: StartScreenActionsOptions,
): StartScreenActions {
  const strings = useStrings();
  const [error, setError] = useState<string | null>(null);
  const [confirmingWipe, setConfirmingWipe] = useState(false);
  const [confirmingNew, setConfirmingNew] = useState(false);
  const [discardingDraftId, setDiscardingDraftId] = useState<string | null>(
    null,
  );

  async function startNew(): Promise<void> {
    setError(null);
    try {
      await options.onNew();
    } catch (cause) {
      setError(strings.start.wipeFailedText(errorText(cause, strings)));
    }
  }

  async function discardDraft(draftId: string): Promise<void> {
    setDiscardingDraftId(null);
    setError(null);
    try {
      await options.onDiscardDraft?.(draftId);
    } catch (cause) {
      setError(strings.start.wipeFailedText(errorText(cause, strings)));
    }
  }

  function requestNew(): void {
    if (isPresent(options.storedConcept)) {
      setConfirmingNew(true);
      return;
    }
    void startNew();
  }

  function confirmWipe(): void {
    setConfirmingWipe(false);
    void startNew();
  }

  function confirmNew(): void {
    setConfirmingNew(false);
    void startNew();
  }

  return {
    error,
    confirmingWipe,
    confirmingNew,
    discardingDraftId,
    setConfirmingWipe,
    setConfirmingNew,
    setDiscardingDraftId,
    requestNew,
    confirmWipe,
    confirmNew,
    discardDraft,
  };
}
