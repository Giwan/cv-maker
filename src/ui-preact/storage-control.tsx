import { useState } from "preact/hooks";
import { persistenceFailureCode } from "../application/browser-storage-predicates.ts";
import { isRememberedStorageMode } from "../application/browser-storage-predicates.ts";
import { hasMessage, isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import type { StorageControlProps } from "../types/ui/wizard.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { FieldError } from "./primitives/field-error.tsx";

function storageStateLabel(
  remembered: boolean,
  strings: ReturnType<typeof useStrings>,
): string {
  return remembered
    ? strings.storage.stateRemembered
    : strings.storage.stateTemporary;
}

function storageActionLabel(
  remembered: boolean,
  busy: string | undefined,
  strings: ReturnType<typeof useStrings>,
): string {
  if (hasMessage(busy)) return busy;
  return remembered
    ? strings.storage.temporaryLabel
    : strings.storage.rememberLabel;
}

export function StorageControl(
  { state, onRemember, onTemporary }: StorageControlProps,
) {
  const strings = useStrings();
  const [confirming, setConfirming] = useState(false);
  const remembered = isRememberedStorageMode(state.storageMode);
  const busy = strings.storage.busyLabels[state.persistence.kind];
  const failureCode = persistenceFailureCode(state.persistence);
  const persistenceError = isPresent(failureCode)
    ? strings.errors[failureCode]()
    : null;
  const askWithdrawal = () => setConfirming(true);
  const cancelWithdrawal = () => setConfirming(false);
  const rememberOnDevice = () => void onRemember();
  const withdrawStorage = () => {
    setConfirming(false);
    void onTemporary();
  };
  const requestStorageAction = remembered ? askWithdrawal : rememberOnDevice;
  const actionLabel = storageActionLabel(remembered, busy, strings);
  return (
    <div class="storage-footnote" aria-live="polite">
      <p class="storage-footnote__state">
        {storageStateLabel(remembered, strings)}
      </p>
      <TextButton
        variant={remembered ? "text" : "outlined"}
        label={actionLabel}
        disabled={hasMessage(busy)}
        onClick={requestStorageAction}
      />
      {hasMessage(persistenceError)
        ? (
          <FieldError>
            {persistenceError}
          </FieldError>
        )
        : null}
      {confirming
        ? (
          <ConfirmDialog
            title={strings.storage.withdrawTitle}
            message={strings.storage.withdrawMessage}
            confirmLabel={strings.storage.withdrawConfirmLabel}
            cancelLabel={strings.storage.withdrawCancelLabel}
            onConfirm={withdrawStorage}
            onCancel={cancelWithdrawal}
          />
        )
        : null}
    </div>
  );
}
