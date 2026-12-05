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
  return exportDownloadStartedText(result.fileName ?? "");
}

function ExportAction(
  { concept, exportServices }: {
    concept: ConceptFile;
    exportServices: ExportServices;
  },
) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const startExport = async () => {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const result = await exportServices.port.exportPdf(concept);
      setStatus(exportResultText(result));
    } catch (cause) {
      setError(exportFailedText(errorMessage(cause)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TextButton
        label={PREVIEW_EXPORT_LABEL}
        disabled={busy}
        onClick={() => void startExport()}
      />
      {isPresent(status) ? <p role="status">{status}</p> : null}
      {isPresent(error)
        ? <p class="field-error" role="alert">{error}</p>
        : null}
    </>
  );
}

function FinishAction(
  { finish }: { finish: FinishServices },
) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
        disabled={busy}
        onClick={() => setConfirming(true)}
      />
      {isPresent(error)
        ? <p class="field-error" role="alert">{error}</p>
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
  return (
    <>
      <PageNotice pageCount={pageCount} />
      {photoMissing ? <PhotoMissingNotice /> : null}
      <iframe
        class="preview-frame"
        src={objectUrl}
        title={PREVIEW_FRAME_TITLE}
      />
      <div class="actions">
        <TextButton label={PREVIEW_BACK_LABEL} onClick={onBack} />
        {isPresent(exportServices)
          ? <ExportAction concept={concept} exportServices={exportServices} />
          : null}
        {isPresent(finish) ? <FinishAction finish={finish} /> : null}
      </div>
    </>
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
