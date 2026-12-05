import { useState } from "preact/hooks";
import { WIZARD_COPY } from "../constants/wizard.ts";
import type { BackToStartProps } from "../types/ui/wizard.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";

export function BackToStart({ needsConfirmation, onExit }: BackToStartProps) {
  const [confirming, setConfirming] = useState(false);

  const requestExit = () => {
    if (needsConfirmation) {
      setConfirming(true);
      return;
    }
    onExit();
  };

  const confirmExit = () => {
    setConfirming(false);
    onExit();
  };

  return (
    <>
      <TextButton label={WIZARD_COPY.backToStartLabel} onClick={requestExit} />
      {confirming
        ? (
          <ConfirmDialog
            title={WIZARD_COPY.backToStartConfirmTitle}
            message={WIZARD_COPY.backToStartConfirmMessage}
            confirmLabel={WIZARD_COPY.backToStartConfirmLabel}
            cancelLabel={WIZARD_COPY.backToStartCancelLabel}
            onConfirm={confirmExit}
            onCancel={() => setConfirming(false)}
          />
        )
        : null}
    </>
  );
}
