import { useEffect, useState } from "preact/hooks";
import { MIME_PDF } from "../constants/media.ts";
import {
  exportDownloadStartedText,
  exportFailedText,
  exportSuccessText,
  PREVIEW_BACK_LABEL,
  PREVIEW_ERROR_BACK_LABEL,
  PREVIEW_EXPORT_LABEL,
  PREVIEW_FINISH_LABEL,
  PREVIEW_FRAME_TITLE,
  PREVIEW_LOADING_TEXT,
  PREVIEW_PHOTO_MISSING_NOTICE,
  PREVIEW_STATE,
  previewErrorText,
} from "../constants/preview.ts";
import { FINISH_COPY, finishFailedText } from "../constants/finish.ts";
import { QID } from "../constants/qids.ts";
import { isError, isPresent } from "../guards.ts";
import { photoFileName } from "../media.ts";
import type { PhotoPort } from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";
import type {
  DraftExportSnapshot,
  ExportServices,
  FinishServices,
  PdfExportResult,
} from "../types/ui/export.ts";
import type {
  PreviewRenderState,
  PreviewScreenProps,
} from "../types/ui/preview.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { PageNotice } from "./page-notice.tsx";
import { TextButton } from "./primitives/text-button.tsx";

let lastExportSnapshot: DraftExportSnapshot | null = null;

function answersJson(concept: ConceptFile): string {
  return JSON.stringify(concept.answers);
}

function registerSuccessfulExport(concept: ConceptFile): void {
  lastExportSnapshot = {
    draftCreatedAt: concept.meta.createdAt,
    answersJson: answersJson(concept),
  };
}

function hasExportForDraft(concept: ConceptFile): boolean {
  return isPresent(lastExportSnapshot) &&
    lastExportSnapshot.draftCreatedAt === concept.meta.createdAt;
}

function hasCurrentExportForDraft(concept: ConceptFile): boolean {
  return hasExportForDraft(concept) &&
    lastExportSnapshot?.answersJson === answersJson(concept);
}

function errorMessage(cause: unknown): string {
  return isError(cause) ? cause.message : String(cause);
}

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
  return <p class="loading" role="status">{PREVIEW_LOADING_TEXT}</p>;
}

function PreviewError(
  { message, onBack }: { message: string; onBack: () => void },
) {
  return (
    <>
      <div class="card card--error" role="alert">
        <p>{previewErrorText(message)}</p>
      </div>
      <div class="actions">
        <TextButton label={PREVIEW_ERROR_BACK_LABEL} onClick={onBack} />
      </div>
    </>
  );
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
      if (!cancelled && !isPresent(bytes)) setMissing(true);
    }).catch(() => {
      if (!cancelled) setMissing(true);
    });
    return () => {
      cancelled = true;
    };
  }, [file, photoPort]);
  return missing;
}

function PhotoMissingNotice() {
  return (
    <div class="notice" role="status">
      <p>{PREVIEW_PHOTO_MISSING_NOTICE}</p>
    </div>
  );
}

function exportResultText(result: PdfExportResult): string {
  if (isPresent(result.path)) return exportSuccessText(result.path);
  if (result.written) return exportSuccessText(result.fileName ?? "");
  return exportDownloadStartedText(result.fileName ?? "");
}

function usePdfExport(
  concept: ConceptFile,
  exportServices: ExportServices | undefined,
) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);
  const [busy, setBusy] = useState(false);

  const startExport = async () => {
    if (!isPresent(exportServices)) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    setSucceeded(false);
    try {
      const result = await exportServices.port.exportPdf(concept);
      if (!isPresent(result)) {
        setStatus(FINISH_COPY.exportCancelledText);
      } else {
        registerSuccessfulExport(concept);
        setStatus(exportResultText(result));
        setSucceeded(true);
      }
    } catch (cause) {
      setError(exportFailedText(errorMessage(cause)));
    } finally {
      setBusy(false);
    }
  };

  return { status, error, succeeded, busy, startExport };
}

function ExportStatus(
  { status, succeeded }: { status: string; succeeded: boolean },
) {
  return (
    <div class="preview-feedback" role="status">
      <p>{status}</p>
      {succeeded
        ? <p class="card-help">{FINISH_COPY.checkBeforeFinishHint}</p>
        : null}
    </div>
  );
}

function finishGateHint(
  concept: ConceptFile,
  exportAvailable: boolean,
): string | null {
  if (!exportAvailable) return null;
  if (hasCurrentExportForDraft(concept)) return null;
  return hasExportForDraft(concept)
    ? FINISH_COPY.exportStaleHint
    : FINISH_COPY.exportRequiredHint;
}

function FinishControl(
  { finish, concept, exportAvailable }: {
    finish: FinishServices;
    concept: ConceptFile;
    exportAvailable: boolean;
  },
) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hint = finishGateHint(concept, exportAvailable);

  const confirmFinish = async () => {
    setBusy(true);
    setError(null);
    try {
      await finish.clearStoredConcept();
      setConfirming(false);
      finish.onFinished();
    } catch (cause) {
      setError(finishFailedText(errorMessage(cause)));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TextButton
        className="filled-button"
        label={PREVIEW_FINISH_LABEL}
        disabled={busy || isPresent(hint)}
        onClick={() => setConfirming(true)}
      />
      {isPresent(hint)
        ? <p class="preview-feedback card-help">{hint}</p>
        : null}
      {isPresent(error)
        ? <p class="preview-feedback field-error" role="alert">{error}</p>
        : null}
      {confirming
        ? (
          <ConfirmDialog
            title={FINISH_COPY.confirmTitle}
            message={FINISH_COPY.confirmMessage}
            confirmLabel={FINISH_COPY.confirmLabel}
            cancelLabel={FINISH_COPY.cancelLabel}
            onConfirm={() => void confirmFinish()}
            onCancel={() => setConfirming(false)}
          />
        )
        : null}
    </>
  );
}

function PreviewActionBar(
  { concept, exportServices, finish, exportRun, onBack }: {
    concept: ConceptFile;
    exportServices: ExportServices | undefined;
    finish: FinishServices | undefined;
    exportRun: ReturnType<typeof usePdfExport>;
    onBack: () => void;
  },
) {
  return (
    <div class="actions preview-actions">
      <TextButton label={PREVIEW_BACK_LABEL} onClick={onBack} />
      {isPresent(exportServices)
        ? (
          <TextButton
            label={PREVIEW_EXPORT_LABEL}
            disabled={exportRun.busy}
            onClick={() => void exportRun.startExport()}
          />
        )
        : null}
      {isPresent(finish)
        ? (
          <FinishControl
            finish={finish}
            concept={concept}
            exportAvailable={isPresent(exportServices)}
          />
        )
        : null}
      {isPresent(exportRun.status)
        ? (
          <ExportStatus
            status={exportRun.status}
            succeeded={exportRun.succeeded}
          />
        )
        : null}
      {isPresent(exportRun.error)
        ? (
          <p class="preview-feedback field-error" role="alert">
            {exportRun.error}
          </p>
        )
        : null}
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
  }: {
    objectUrl: string;
    pageCount: number;
    concept: ConceptFile;
    exportServices?: ExportServices;
    finish?: FinishServices;
    photoMissing: boolean;
    onBack: () => void;
  },
) {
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
      {photoMissing ? <PhotoMissingNotice /> : null}
      <iframe
        class="preview-frame"
        src={objectUrl}
        title={PREVIEW_FRAME_TITLE}
      />
    </div>
  );
}

export function PreviewScreen(
  { concept, preview, exportServices, finish, photoPort, onBack }:
    PreviewScreenProps,
) {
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
          message: errorMessage(cause),
        });
      }
    });
    return () => {
      cancelled = true;
      if (isPresent(created)) preview.urls.revoke(created);
    };
  }, [concept, preview]);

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
