import { useState } from "preact/hooks";
import type {
  EditorRemoveConfirmation,
  EditorRemoveDialogProps,
} from "../types/ui/editor.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { useStrings } from "./locale-context.ts";

export function useEditorRemoveConfirmation(
  remove: () => void,
): EditorRemoveConfirmation {
  const [confirming, setConfirming] = useState(false);
  const request = () => setConfirming(true);
  const cancel = () => setConfirming(false);
  const confirm = () => {
    setConfirming(false);
    remove();
  };
  return { confirming, request, confirm, cancel };
}

export function EditorRemoveDialog(
  { confirmation, title, confirmLabel }: EditorRemoveDialogProps,
) {
  const strings = useStrings();
  if (!confirmation.confirming) return null;
  return (
    <ConfirmDialog
      title={title}
      message={strings.editor.removeConfirmMessage}
      confirmLabel={confirmLabel}
      cancelLabel={strings.common.cancel}
      onConfirm={confirmation.confirm}
      onCancel={confirmation.cancel}
    />
  );
}
