import { useState } from "preact/hooks";
import { backToStartMessage, WIZARD_COPY } from "../constants/wizard.ts";
import { isPresent } from "../guards.ts";
import type { BackToStartProps } from "../types/ui/wizard.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { usePdfExport } from "./use-pdf-export.ts";

export function BackToStart(
  { needsConfirmation, onExit, concept, exportServices }: BackToStartProps,
) {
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
      <TextButton label={WIZARD_COPY.backToStartLabel} onClick={requestExit} />
      {confirming
        ? (
          <ConfirmDialog
            title={WIZARD_COPY.backToStartConfirmTitle}
            message={backToStartMessage(offersSave)}
            confirmLabel={offersSave
              ? WIZARD_COPY.backToStartDiscardLabel
              : WIZARD_COPY.backToStartConfirmLabel}
            cancelLabel={WIZARD_COPY.backToStartCancelLabel}
            onConfirm={confirmExit}
            onCancel={() => setConfirming(false)}
            saveLabel={offersSave
              ? WIZARD_COPY.backToStartSaveLabel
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
