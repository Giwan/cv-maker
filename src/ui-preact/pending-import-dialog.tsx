import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import type { PendingImportDialogProps } from "../types/ui/import.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";

export function PendingImportDialog(
  { pendingImport, error, busy, onContinue, onCancel }:
    PendingImportDialogProps,
) {
  const strings = useStrings();
  if (!isPresent(pendingImport)) return null;
  return (
    <ConfirmDialog
      title={strings.wizard.importConflictTitle}
      message={strings.wizard.importConflictMessage}
      confirmLabel={strings.wizard.importConflictContinueLabel}
      cancelLabel={strings.wizard.importConflictCancelLabel}
      onConfirm={onContinue}
      onCancel={onCancel}
      busy={busy}
      error={error}
    />
  );
}
