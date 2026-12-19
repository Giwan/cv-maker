import { useEffect, useState } from "preact/hooks";
import { ARIA_ROLE } from "../constants/ui.ts";
import { MIME_PDF } from "../constants/media.ts";
import { PREVIEW_STATE } from "../constants/preview.ts";
import { QID } from "../constants/qids.ts";
import { errorText } from "../locales.ts";
import { isPresent } from "../guards.ts";
import { photoFileName } from "../media.ts";
import { withValue } from "./dom-events.ts";
import type { UiStrings } from "../types/locale.ts";
import type { PhotoPort } from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";
import type { ExportServices } from "../types/ui/export.ts";
import type {
  ExportActionProps,
  ExportErrorNoticeProps,
  ExportStatusProps,
  FinishCheckHintProps,
  FinishConfirmDialogProps,
  FinishControlProps,
  FinishErrorNoticeProps,
  FinishHintProps,
  PhotoMissingNoticeProps,
  PreviewActionBarProps,
  PreviewErrorProps,
  PreviewReadyProps,
  PreviewRenderState,
  PreviewScreenProps,
} from "../types/ui/preview.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { CvText } from "./cv-text.tsx";
import { Notice } from "./notice.tsx";
import { PageNotice } from "./page-notice.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { usePdfExport } from "./use-pdf-export.ts";
import { CardHelp } from "./primitives/card-help.tsx";
import { Actions } from "./primitives/actions.tsx";
import { ErrorCard } from "./primitives/card.tsx";
import { Loading } from "./primitives/loading.tsx";
import { useStrings } from "./locale-context.ts";
import { useCurrent } from "./use-current.ts";

function isReady(
  state: PreviewRenderState,
): state is Extract<PreviewRenderState, { objectUrl: string }> {
  return state.kind === PREVIEW_STATE.ready;
}

function isFailed(
  state: PreviewRenderState,
): state is Extract<PreviewRenderState, { message: string }> {
  return state.kind === PREVIEW_STATE.failed;
}

function PreviewLoading() {
  const strings = useStrings();
  return <Loading>{strings.preview.loadingText}</Loading>;
}

function PreviewError({ message, onBack }: PreviewErrorProps) {
  const strings = useStrings();
  return (
    <>
      <ErrorCard>
        <p>
          <CvText text={strings.preview.errorText(message)} />
        </p>
      </ErrorCard>
      <Actions>
        <TextButton label={strings.preview.errorBackLabel} onClick={onBack} />
      </Actions>
    </>
  );
}

function shouldFlagMissingPhoto(
  cancelled: boolean,
  bytes: Uint8Array | null,
): boolean {
  return !cancelled && !isPresent(bytes);
}

function usePhotoMissing(
  concept: ConceptFile,
  photoPort: PhotoPort | undefined,
): boolean {
  const [missing, setMissing] = useState(false);
  const file = photoFileName(concept.answers[QID.photo]);
  useEffect(() => {
    let cancelled = false;
    setMissing(false);
    if (!isPresent(file) || !isPresent(photoPort)) return;
    photoPort.read(file).then((bytes) => {
      if (shouldFlagMissingPhoto(cancelled, bytes)) setMissing(true);
    }).catch(() => {
      if (!cancelled) setMissing(true);
    });
    return () => {
      cancelled = true;
    };
  }, [file, photoPort]);
  return missing;
}

function PhotoMissingNotice({ visible }: PhotoMissingNoticeProps) {
  const strings = useStrings();
  if (!visible) return null;
  return (
    <Notice>
      <p>{strings.preview.photoMissingNotice}</p>
    </Notice>
  );
}

function FinishCheckHint({ visible }: FinishCheckHintProps) {
  const strings = useStrings();
  if (!visible) return null;
  return <CardHelp>{strings.finish.checkBeforeFinishHint}</CardHelp>;
}

function ExportStatus({ status, succeeded }: ExportStatusProps) {
  if (!isPresent(status)) return null;
  return (
    <div class="preview-feedback" role={ARIA_ROLE.status}>
      <p>
        <CvText text={status} />
      </p>
      <FinishCheckHint visible={succeeded} />
    </div>
  );
}

function finishActionDisabled(busy: boolean, hint: string | null): boolean {
  return busy || isPresent(hint);
}

function finishGateHint(
  concept: ConceptFile,
  exportServices: ExportServices | undefined,
  strings: UiStrings,
): string | null {
  if (!isPresent(exportServices)) return null;
  if (exportServices.hasCurrentExportForDraft(concept)) return null;
  return exportServices.hasExportForDraft(concept)
    ? strings.finish.exportStaleHint
    : strings.finish.exportRequiredHint;
}

function FinishHint({ hint }: FinishHintProps) {
  if (!isPresent(hint)) return null;
  return (
    <p class="preview-feedback card-help">
      <CvText text={hint} />
    </p>
  );
}

function FinishErrorNotice({ error }: FinishErrorNoticeProps) {
  if (!isPresent(error)) return null;
  return (
    <p class="preview-feedback field-error" role={ARIA_ROLE.alert}>
      <CvText text={error} />
    </p>
  );
}

function FinishConfirmDialog(
  { confirming, onConfirm, onCancel }: FinishConfirmDialogProps,
) {
  const strings = useStrings();
  if (!confirming) return null;
  return (
    <ConfirmDialog
      title={strings.finish.confirmTitle}
      message={strings.finish.confirmMessage}
      confirmLabel={strings.finish.confirmLabel}
      cancelLabel={strings.finish.cancelLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}

function FinishControl(
  { finish, concept, exportServices }: FinishControlProps,
) {
  const strings = useStrings();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!isPresent(finish)) return null;
  const service = finish;
  const hint = finishGateHint(concept, exportServices, strings);

  const confirmFinish = async () => {
    setBusy(true);
    setError(null);
    try {
      await service.clearStoredConcept();
      setConfirming(false);
      finish.onFinished();
    } catch (cause) {
      setError(strings.finish.failedText(errorText(cause, strings)));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <FilledButton
        label={strings.preview.finishLabel}
        disabled={finishActionDisabled(busy, hint)}
        onClick={withValue(true, setConfirming)}
      />
      <FinishHint hint={hint} />
      <FinishErrorNotice error={error} />
      <FinishConfirmDialog
        confirming={confirming}
        onConfirm={confirmFinish}
        onCancel={withValue(false, setConfirming)}
      />
    </>
  );
}

function ExportAction({ exportServices, busy, onExport }: ExportActionProps) {
  const strings = useStrings();
  if (!isPresent(exportServices)) return null;
  return (
    <TextButton
      label={strings.preview.exportLabel}
      disabled={busy}
      onClick={onExport}
    />
  );
}

function ExportErrorNotice({ error }: ExportErrorNoticeProps) {
  if (!isPresent(error)) return null;
  return (
    <p class="preview-feedback field-error" role={ARIA_ROLE.alert}>
      <CvText text={error} />
    </p>
  );
}

function PreviewActionBar(
  { concept, exportServices, finish, exportRun, onBack }: PreviewActionBarProps,
) {
  const strings = useStrings();
  return (
    <div class="actions preview-actions">
      <TextButton label={strings.preview.backLabel} onClick={onBack} />
      <ExportAction
        exportServices={exportServices}
        busy={exportRun.busy}
        onExport={exportRun.startExport}
      />
      <FinishControl
        finish={finish}
        concept={concept}
        exportServices={exportServices}
      />
      <ExportStatus
        status={exportRun.status}
        succeeded={exportRun.succeeded}
      />
      <ExportErrorNotice error={exportRun.error} />
    </div>
  );
}

function PreviewReady(
  {
    objectUrl,
    pageCount,
    concept,
    exportServices,
    finish,
    photoMissing,
    onBack,
  }: PreviewReadyProps,
) {
  const strings = useStrings();
  const exportRun = usePdfExport(concept, exportServices);
  return (
    <div class="preview">
      <PreviewActionBar
        concept={concept}
        exportServices={exportServices}
        finish={finish}
        exportRun={exportRun}
        onBack={onBack}
      />
      <PageNotice pageCount={pageCount} />
      <PhotoMissingNotice visible={photoMissing} />
      <iframe
        class="preview-frame"
        src={objectUrl}
        title={strings.preview.frameTitle}
      />
    </div>
  );
}

export function PreviewScreen(
  { concept, preview, exportServices, finish, photoPort, onBack }:
    PreviewScreenProps,
) {
  const strings = useStrings();
  const stringsRef = useCurrent(strings);
  const [state, setState] = useState<PreviewRenderState>({
    kind: PREVIEW_STATE.rendering,
  });
  const photoMissing = usePhotoMissing(concept, photoPort);

  useEffect(() => {
    let cancelled = false;
    let created: string | null = null;
    setState({ kind: PREVIEW_STATE.rendering });
    preview.port.render(concept).then((result) => {
      if (cancelled) return;
      created = preview.urls.create(result.bytes, MIME_PDF);
      setState({
        kind: PREVIEW_STATE.ready,
        objectUrl: created,
        pageCount: result.pageCount,
      });
    }).catch((cause) => {
      if (!cancelled) {
        setState({
          kind: PREVIEW_STATE.failed,
          message: errorText(cause, stringsRef.current),
        });
      }
    });
    return () => {
      cancelled = true;
      if (isPresent(created)) preview.urls.revoke(created);
    };
  }, [concept, preview, stringsRef]);

  if (isReady(state)) {
    return (
      <PreviewReady
        objectUrl={state.objectUrl}
        pageCount={state.pageCount}
        concept={concept}
        exportServices={exportServices}
        finish={finish}
        photoMissing={photoMissing}
        onBack={onBack}
      />
    );
  }
  if (isFailed(state)) {
    return <PreviewError message={state.message} onBack={onBack} />;
  }
  return <PreviewLoading />;
}
