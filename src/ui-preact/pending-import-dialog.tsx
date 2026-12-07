import { importConflictMessage, WIZARD_COPY } from "../constants/wizard.ts";
import { isPresent } from "../guards.ts";
import type { PendingImportDialogProps } from "../types/ui/import.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";

export function PendingImportDialog(
  { pendingImport, error, busy, onContinue, onCancel }:
    PendingImportDialogProps,
) {
  if (!isPresent(pendingImport)) return null;
  return (
    <ConfirmDialog
      title={WIZARD_COPY.importConflictTitle}
      message={importConflictMessage(
        pendingImport.compatibility.usedId,
        pendingImport.compatibility.currentId,
      )}
      confirmLabel={WIZARD_COPY.importConflictContinueLabel}
      cancelLabel={WIZARD_COPY.importConflictCancelLabel}
      onConfirm={onContinue}
      onCancel={onCancel}
      busy={busy}
      error={error}
    />
  );
}
