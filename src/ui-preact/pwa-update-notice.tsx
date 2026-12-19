import { useEffect, useRef, useState } from "preact/hooks";
import { ARIA_ROLE } from "../constants/ui.ts";
import { hasContent, hasMessage, isPresent } from "../guards.ts";
import type { UiStrings } from "../types/locale.ts";
import type { ConfirmDialogSaveAction } from "../types/ui/export.ts";
import type { ConceptFile } from "../types/session.ts";
import type {
  PwaSaveButtonProps,
  PwaUpdateActionsProps,
  PwaUpdateConfirmDialogProps,
  PwaUpdateFeedbackErrorProps,
  PwaUpdateFeedbackProps,
  PwaUpdateFeedbackStatusProps,
  PwaUpdateNoticeProps,
} from "../types/pwa.ts";
import { useStrings } from "./locale-context.ts";
import { canExportConcept, hasUnexportedAnswers } from "./export-freshness.ts";
import {
  exportWritesBeforeReturning,
  isCompletedPdfSave,
} from "./export-completion.ts";
import { usePdfExport } from "./use-pdf-export.ts";
import { useSessionSnapshot } from "./use-session-snapshot.ts";
import { useMounted } from "./use-mounted.ts";
import { restoreFocus } from "./dom-focus.ts";
import { withValue } from "./dom-events.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { CvText } from "./cv-text.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { CardHelp } from "./primitives/card-help.tsx";
import { CardTitle } from "./primitives/card.tsx";
import { FieldError } from "./primitives/field-error.tsx";

function hasAnswers(concept: ConceptFile | null): boolean {
  return hasContent(concept?.answers);
}

function bodyText(
  concept: ConceptFile | null,
  answersUnexported: boolean,
  strings: UiStrings,
): string {
  if (!hasAnswers(concept)) return strings.pwa.emptyBody;
  if (answersUnexported) return strings.pwa.unsavedBody;
  return strings.pwa.exportedBody;
}

function shouldFocusRefresh(
  succeeded: boolean,
  confirming: boolean,
): boolean {
  return succeeded && !confirming;
}

function offersPdfSave(
  exportAvailable: boolean,
  answersUnexported: boolean,
): boolean {
  return exportAvailable && answersUnexported;
}

function updateSaveLabel(
  refreshesAfterSave: boolean,
  strings: UiStrings,
): string {
  return refreshesAfterSave
    ? strings.pwa.confirmSaveLabel
    : strings.pwa.saveAction;
}

function updateSaveAction(
  exportAvailable: boolean,
  refreshesAfterSave: boolean,
  onSave: () => void,
  strings: UiStrings,
): ConfirmDialogSaveAction | undefined {
  if (!exportAvailable) return undefined;
  return { label: updateSaveLabel(refreshesAfterSave, strings), onSave };
}

function saveButtonLabel(busy: boolean, strings: UiStrings): string {
  return busy ? strings.pwa.savingAction : strings.pwa.saveAction;
}

function refreshButtonLabel(refreshBusy: boolean, strings: UiStrings): string {
  return refreshBusy ? strings.pwa.preparingAction : strings.pwa.refreshAction;
}

function usePreviousFocus() {
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
  }, []);
  return previousFocus;
}

function PwaUpdateFeedbackError({ error }: PwaUpdateFeedbackErrorProps) {
  if (!hasMessage(error)) return null;
  return (
    <FieldError>
      <CvText text={error} />
    </FieldError>
  );
}

function PwaUpdateFeedbackStatus({ status }: PwaUpdateFeedbackStatusProps) {
  if (!hasMessage(status)) return null;
  return (
    <p class="pwa-update__status" role={ARIA_ROLE.status}>
      <CvText text={status} />
    </p>
  );
}

function PwaUpdateFeedback({ status, error }: PwaUpdateFeedbackProps) {
  return (
    <>
      <PwaUpdateFeedbackError error={error} />
      <PwaUpdateFeedbackStatus status={status} />
    </>
  );
}

function PwaUpdateConfirmDialog(
  {
    confirming,
    exportAvailable,
    busy,
    error,
    notice,
    onRefreshWithoutSaving,
    onCancel,
    onSave,
    refreshesAfterSave,
  }: PwaUpdateConfirmDialogProps,
) {
  const strings = useStrings();
  if (!confirming) return null;
  return (
    <ConfirmDialog
      title={strings.pwa.confirmTitle}
      message={strings.pwa.confirmMessage}
      confirmLabel={strings.pwa.confirmRefreshLabel}
      cancelLabel={strings.common.cancel}
      onConfirm={onRefreshWithoutSaving}
      onCancel={onCancel}
      save={updateSaveAction(
        exportAvailable,
        refreshesAfterSave,
        onSave,
        strings,
      )}
      busy={busy}
      error={error}
      notice={notice}
    />
  );
}

function PwaSaveButton(
  { offersSave, busy, disabled, onSave }: PwaSaveButtonProps,
) {
  const strings = useStrings();
  if (!offersSave) return null;
  return (
    <FilledButton
      label={saveButtonLabel(busy, strings)}
      disabled={disabled}
      onClick={onSave}
    />
  );
}

function PwaUpdateActions(
  {
    offersSave,
    saveBusy,
    refreshBusy,
    refreshEmphasised,
    focusRefresh,
    onSave,
    onRefresh,
    onDismiss,
  }: PwaUpdateActionsProps,
) {
  const strings = useStrings();
  const refreshRef = useRef<HTMLButtonElement>(null);
  const actionsBusy = saveBusy || refreshBusy;
  const refreshVariant = refreshEmphasised ? "filled" : "outlined";

  useEffect(() => {
    if (focusRefresh) refreshRef.current?.focus();
  }, [focusRefresh]);

  return (
    <div class="pwa-update__actions">
      <PwaSaveButton
        offersSave={offersSave}
        busy={saveBusy}
        disabled={actionsBusy}
        onSave={onSave}
      />
      <TextButton
        variant={refreshVariant}
        buttonRef={refreshRef}
        label={refreshButtonLabel(refreshBusy, strings)}
        disabled={actionsBusy}
        onClick={onRefresh}
      />
      <TextButton
        label={strings.pwa.dismissAction}
        disabled={actionsBusy}
        onClick={onDismiss}
      />
    </div>
  );
}

export function PwaUpdateNotice(
  {
    controller,
    sessionController,
    exportServices,
    busy = false,
    onDismiss,
  }: PwaUpdateNoticeProps,
) {
  const strings = useStrings();
  const [confirming, setConfirming] = useState(false);
  const mounted = useMounted();
  const previousFocus = usePreviousFocus();
  const concept = useSessionSnapshot(sessionController).concept;
  const exportRun = usePdfExport(concept, exportServices);
  const exportAvailable = canExportConcept(concept, exportServices);
  const answersUnexported = hasUnexportedAnswers(concept, exportServices);
  const dialogBusy = exportRun.busy || busy;
  const refreshesAfterSave = exportWritesBeforeReturning(exportServices);

  const dismissNotice = () => {
    onDismiss();
    restoreFocus(previousFocus.current);
  };

  const requestRefresh = () => {
    if (answersUnexported) {
      setConfirming(true);
      return;
    }
    controller.applyUpdate();
  };

  const refreshWithoutSaving = () => {
    setConfirming(false);
    controller.applyUpdate();
  };

  const saveBeforeRefresh = async () => {
    const result = await exportRun.startExport();
    if (!isPresent(result) || !mounted.current) return;
    setConfirming(false);
    if (isCompletedPdfSave(result)) controller.applyUpdate();
  };

  return (
    <>
      <aside
        class="pwa-update"
        role={ARIA_ROLE.region}
        aria-live="polite"
        aria-labelledby="pwa-update-title"
      >
        <div class="pwa-update__content">
          <CardTitle id="pwa-update-title">{strings.pwa.title}</CardTitle>
          <CardHelp>{bodyText(concept, answersUnexported, strings)}</CardHelp>
          <PwaUpdateFeedback
            status={exportRun.status}
            error={exportRun.error}
          />
        </div>
        <PwaUpdateActions
          offersSave={offersPdfSave(exportAvailable, answersUnexported)}
          saveBusy={exportRun.busy}
          refreshBusy={busy}
          refreshEmphasised={!answersUnexported}
          focusRefresh={shouldFocusRefresh(exportRun.succeeded, confirming)}
          onSave={exportRun.startExport}
          onRefresh={requestRefresh}
          onDismiss={dismissNotice}
        />
      </aside>
      <PwaUpdateConfirmDialog
        confirming={confirming}
        exportAvailable={exportAvailable}
        refreshesAfterSave={refreshesAfterSave}
        busy={dialogBusy}
        error={exportRun.error}
        notice={exportRun.status}
        onRefreshWithoutSaving={refreshWithoutSaving}
        onCancel={withValue(false, setConfirming)}
        onSave={saveBeforeRefresh}
      />
    </>
  );
}
