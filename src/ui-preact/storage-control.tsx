import { useState } from "preact/hooks";
import {
  PERSISTENCE_KIND,
  STORAGE_MODE,
} from "../constants/browser-storage.ts";
import { STORAGE_CONTROL_COPY } from "../constants/storage-ui.ts";
import { isPresent } from "../guards.ts";
import type { StorageControlProps } from "../types/ui/wizard.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";

function busyLabel(kind: string): string | null {
  if (kind === PERSISTENCE_KIND.saving) return STORAGE_CONTROL_COPY.savingLabel;
  if (kind === PERSISTENCE_KIND.clearing) {
    return STORAGE_CONTROL_COPY.clearingLabel;
  }
  return null;
}

export function StorageControl(
  { state, onRemember, onTemporary }: StorageControlProps,
) {
  const [confirming, setConfirming] = useState(false);
  const remembered = state.storageMode === STORAGE_MODE.remembered;
  const busy = busyLabel(state.persistence.kind);
  return (
    <section class="card storage-control" aria-live="polite">
      <div class="card-head">
        <div>
          <h2 class="card-title">
            {remembered
              ? STORAGE_CONTROL_COPY.rememberedTitle
              : STORAGE_CONTROL_COPY.temporaryTitle}
          </h2>
          <p class="card-help">
            {remembered
              ? STORAGE_CONTROL_COPY.rememberedBody
              : STORAGE_CONTROL_COPY.temporaryBody}
          </p>
        </div>
      </div>
      <div class="actions">
        {remembered
          ? (
            <TextButton
              label={busy ?? STORAGE_CONTROL_COPY.temporaryLabel}
              disabled={isPresent(busy)}
              onClick={() => setConfirming(true)}
            />
          )
          : (
            <TextButton
              className="filled-button"
              label={busy ?? STORAGE_CONTROL_COPY.rememberLabel}
              disabled={isPresent(busy)}
              onClick={() => void onRemember()}
            />
          )}
      </div>
      {state.persistence.kind === PERSISTENCE_KIND.saveFailed ||
          state.persistence.kind === PERSISTENCE_KIND.clearFailed
        ? <p class="field-error" role="alert">{state.persistence.message}</p>
        : null}
      {confirming
        ? (
          <ConfirmDialog
            title={STORAGE_CONTROL_COPY.withdrawTitle}
            message={STORAGE_CONTROL_COPY.withdrawMessage}
            confirmLabel={STORAGE_CONTROL_COPY.withdrawConfirmLabel}
            cancelLabel={STORAGE_CONTROL_COPY.withdrawCancelLabel}
            onConfirm={() => {
              setConfirming(false);
              void onTemporary();
            }}
            onCancel={() => setConfirming(false)}
          />
        )
        : null}
    </section>
  );
}
