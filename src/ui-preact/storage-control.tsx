import { useState } from "preact/hooks";
import {
  isRememberedStorageMode,
  persistenceFailureMessage,
} from "../application/browser-storage-predicates.ts";
import {
  STORAGE_BUSY_LABELS,
  STORAGE_CONTROL_COPY,
} from "../constants/storage-ui.ts";
import { hasMessage } from "../guards.ts";
import type { StorageControlProps } from "../types/ui/wizard.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { FieldError } from "./primitives/field-error.tsx";

function storageStateLabel(remembered: boolean): string {
  return remembered
    ? STORAGE_CONTROL_COPY.stateRemembered
    : STORAGE_CONTROL_COPY.stateTemporary;
}

function storageActionLabel(
  remembered: boolean,
  busy: string | undefined,
): string {
  if (hasMessage(busy)) return busy;
  return remembered
    ? STORAGE_CONTROL_COPY.temporaryLabel
    : STORAGE_CONTROL_COPY.rememberLabel;
}

export function StorageControl(
  { state, onRemember, onTemporary }: StorageControlProps,
) {
  const [confirming, setConfirming] = useState(false);
  const remembered = isRememberedStorageMode(state.storageMode);
  const busy = STORAGE_BUSY_LABELS[state.persistence.kind];
  const persistenceError = persistenceFailureMessage(state.persistence);
  const askWithdrawal = () => setConfirming(true);
  const cancelWithdrawal = () => setConfirming(false);
  const rememberOnDevice = () => void onRemember();
  const withdrawStorage = () => {
    setConfirming(false);
    void onTemporary();
  };
  const requestStorageAction = remembered ? askWithdrawal : rememberOnDevice;
  const actionLabel = storageActionLabel(remembered, busy);
  return (
    <div class="storage-footnote" aria-live="polite">
      <p class="storage-footnote__state">
        {storageStateLabel(remembered)}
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
            title={STORAGE_CONTROL_COPY.withdrawTitle}
            message={STORAGE_CONTROL_COPY.withdrawMessage}
            confirmLabel={STORAGE_CONTROL_COPY.withdrawConfirmLabel}
            cancelLabel={STORAGE_CONTROL_COPY.withdrawCancelLabel}
            onConfirm={withdrawStorage}
            onCancel={cancelWithdrawal}
          />
        )
        : null}
    </div>
  );
}
