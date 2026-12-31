import { useState } from "preact/hooks";
import { REFRESH_ICON_PATH } from "../constants/icons.ts";
import { withValue } from "./dom-events.ts";
import { useStrings } from "./locale-context.ts";
import type {
  BackToStartProps,
  ExitConfirmationDialogProps,
} from "../types/ui/wizard.ts";
import type { ConfirmDialogSaveAction } from "../types/ui/export.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { usePdfExport } from "./use-pdf-export.ts";
import { canExportConcept } from "./export-freshness.ts";

function exitConfirmLabel(
  offersSave: boolean,
  strings: ReturnType<typeof useStrings>,
): string {
  return offersSave
    ? strings.wizard.backToStartDiscardLabel
    : strings.wizard.backToStartConfirmLabel;
}

function exitSaveAction(
  offersSave: boolean,
  onSave: () => void,
  strings: ReturnType<typeof useStrings>,
): ConfirmDialogSaveAction | undefined {
  if (!offersSave) return undefined;
  return { label: strings.wizard.backToStartSaveLabel, onSave };
}

function ExitConfirmationDialog(
  {
    confirming,
    offersSave,
    busy,
    error,
    notice,
    onConfirm,
    onCancel,
    onSave,
  }: ExitConfirmationDialogProps,
) {
  const strings = useStrings();
  if (!confirming) return null;
  return (
    <ConfirmDialog
      title={strings.wizard.backToStartConfirmTitle}
      message={strings.wizard.backToStartMessage(offersSave)}
      confirmLabel={exitConfirmLabel(offersSave, strings)}
      cancelLabel={strings.wizard.backToStartCancelLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
      save={exitSaveAction(offersSave, onSave, strings)}
      busy={busy}
      error={error}
      notice={notice}
    />
  );
}

export function BackToStart(
  { needsConfirmation, onExit, concept, exportServices }: BackToStartProps,
) {
  const strings = useStrings();
  const [confirming, setConfirming] = useState(false);
  const exportRun = usePdfExport(concept, exportServices);
  const offersSave = canExportConcept(concept, exportServices);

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
        className="sidebar-start-over"
        iconPath={REFRESH_ICON_PATH}
        iconSize={17}
        label={strings.wizard.backToStartLabel}
        onClick={requestExit}
      />
      <ExitConfirmationDialog
        confirming={confirming}
        offersSave={offersSave}
        busy={exportRun.busy}
        error={exportRun.error}
        notice={exportRun.status}
        onConfirm={confirmExit}
        onCancel={withValue(false, setConfirming)}
        onSave={saveAndExit}
      />
    </>
  );
}
