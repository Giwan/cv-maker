import { useState } from "preact/hooks";
import {
  BOOKMARK_ADD_ICON_PATH,
  CHECK_CIRCLE_ICON_PATH,
  DELETE_OUTLINE_ICON_PATH,
  VISIBILITY_OFF_ICON_PATH,
} from "../constants/icons.ts";
import { persistenceFailureCode } from "../application/browser-storage-predicates.ts";
import { isRememberedStorageMode } from "../application/browser-storage-predicates.ts";
import { hasMessage, isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import type {
  StorageControlProps,
  WithdrawalDialogProps,
} from "../types/ui/wizard.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { ErrorNotice } from "./primitives/error-notice.tsx";
import { Icon } from "./primitives/icon.tsx";

function storageStateLabel(
  remembered: boolean,
  strings: ReturnType<typeof useStrings>,
): string {
  return remembered
    ? strings.storage.stateBrowserRemembered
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

function storageActionClassName(
  remembered: boolean,
): string | undefined {
  return remembered ? undefined : "storage-action--primary";
}

function storageStateIcon(remembered: boolean): string {
  return remembered ? CHECK_CIRCLE_ICON_PATH : VISIBILITY_OFF_ICON_PATH;
}

function storageStateIconClass(remembered: boolean): string {
  const base = "storage-footnote__icon";
  return remembered ? `${base} storage-footnote__icon--saved` : base;
}

function storageActionIcon(remembered: boolean): string {
  return remembered ? DELETE_OUTLINE_ICON_PATH : BOOKMARK_ADD_ICON_PATH;
}

function storageActionFor(
  remembered: boolean,
  askWithdrawal: () => void,
  rememberOnDevice: () => void,
): () => void {
  return remembered ? askWithdrawal : rememberOnDevice;
}

function WithdrawalDialog(
  { confirming, onConfirm, onCancel }: WithdrawalDialogProps,
) {
  const strings = useStrings();
  if (!confirming) return null;
  return (
    <ConfirmDialog
      title={strings.storage.withdrawTitle}
      message={strings.storage.withdrawMessage}
      confirmLabel={strings.storage.withdrawConfirmLabel}
      cancelLabel={strings.storage.withdrawCancelLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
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
  const requestStorageAction = storageActionFor(
    remembered,
    askWithdrawal,
    rememberOnDevice,
  );
  const actionLabel = storageActionLabel(remembered, busy, strings);
  return (
    <div class="storage-footnote" aria-live="polite">
      <p class="storage-footnote__state">
        <Icon
          path={storageStateIcon(remembered)}
          size={16}
          className={storageStateIconClass(remembered)}
        />
        <span>{storageStateLabel(remembered, strings)}</span>
      </p>
      <TextButton
        className={storageActionClassName(remembered)}
        iconPath={storageActionIcon(remembered)}
        iconSize={17}
        label={actionLabel}
        disabled={hasMessage(busy)}
        onClick={requestStorageAction}
      />
      <ErrorNotice error={persistenceError} />
      <WithdrawalDialog
        confirming={confirming}
        onConfirm={withdrawStorage}
        onCancel={cancelWithdrawal}
      />
    </div>
  );
}
