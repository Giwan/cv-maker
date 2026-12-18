import { useState } from "preact/hooks";
import { isPresent } from "../guards.ts";
import { useStrings } from "./locale-context.ts";
import type { BackToStartProps } from "../types/ui/wizard.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { usePdfExport } from "./use-pdf-export.ts";

export function BackToStart(
  { needsConfirmation, onExit, concept, exportServices }: BackToStartProps,
) {
  const strings = useStrings();
  const [confirming, setConfirming] = useState(false);
  const exportRun = usePdfExport(concept, exportServices);
  const offersSave = isPresent(concept) && isPresent(exportServices);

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

  const saveAndExit = async () => {
    if (await exportRun.startExport()) confirmExit();
  };

  return (
    <>
      <TextButton
        label={strings.wizard.backToStartLabel}
        onClick={requestExit}
      />
      {confirming
        ? (
          <ConfirmDialog
            title={strings.wizard.backToStartConfirmTitle}
            message={strings.wizard.backToStartMessage(offersSave)}
            confirmLabel={offersSave
              ? strings.wizard.backToStartDiscardLabel
              : strings.wizard.backToStartConfirmLabel}
            cancelLabel={strings.wizard.backToStartCancelLabel}
            onConfirm={confirmExit}
            onCancel={() => setConfirming(false)}
            saveLabel={offersSave
              ? strings.wizard.backToStartSaveLabel
              : undefined}
            onSave={offersSave ? () => void saveAndExit() : undefined}
            busy={exportRun.busy}
            error={exportRun.error}
          />
        )
        : null}
    </>
  );
}
