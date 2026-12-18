import { useEffect, useState } from "preact/hooks";
import { ARIA_ROLE } from "../constants/ui.ts";
import { MIME_PDF } from "../constants/media.ts";
import { PREVIEW_STATE } from "../constants/preview.ts";
import { QID } from "../constants/qids.ts";
import { errorText } from "../locales.ts";
import { isPresent } from "../guards.ts";
import { photoFileName } from "../media.ts";
import type { UiStrings } from "../types/locale.ts";
import type { PhotoPort } from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";
import type { ExportServices, FinishServices } from "../types/ui/export.ts";
import type {
  PreviewRenderState,
  PreviewScreenProps,
} from "../types/ui/preview.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { CvText } from "./cv-text.tsx";
import { Notice } from "./notice.tsx";
import { PageNotice } from "./page-notice.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import {
  hasCurrentExportForDraft,
  hasExportForDraft,
  usePdfExport,
} from "./use-pdf-export.ts";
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

function PreviewError(
  { message, onBack }: { message: string; onBack: () => void },
) {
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
  const strings = useStrings();
  return (
    <Notice>
      <p>{strings.preview.photoMissingNotice}</p>
    </Notice>
  );
}

function ExportStatus(
  { status, succeeded }: { status: string; succeeded: boolean },
) {
  const strings = useStrings();
  return (
    <div class="preview-feedback" role={ARIA_ROLE.status}>
      <p>
        <CvText text={status} />
      </p>
      {succeeded
        ? <CardHelp>{strings.finish.checkBeforeFinishHint}</CardHelp>
        : null}
    </div>
  );
}

function finishGateHint(
  concept: ConceptFile,
  exportAvailable: boolean,
  strings: UiStrings,
): string | null {
  if (!exportAvailable) return null;
  if (hasCurrentExportForDraft(concept)) return null;
  return hasExportForDraft(concept)
    ? strings.finish.exportStaleHint
    : strings.finish.exportRequiredHint;
}

function FinishControl(
  { finish, concept, exportAvailable }: {
    finish: FinishServices;
    concept: ConceptFile;
    exportAvailable: boolean;
  },
) {
  const strings = useStrings();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hint = finishGateHint(concept, exportAvailable, strings);

  const confirmFinish = async () => {
    setBusy(true);
    setError(null);
    try {
      await finish.clearStoredConcept();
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
        disabled={busy || isPresent(hint)}
        onClick={() => setConfirming(true)}
      />
      {isPresent(hint)
        ? (
          <p class="preview-feedback card-help">
            <CvText text={hint} />
          </p>
        )
        : null}
      {isPresent(error)
        ? (
          <p class="preview-feedback field-error" role={ARIA_ROLE.alert}>
            <CvText text={error} />
          </p>
        )
        : null}
      {confirming
        ? (
          <ConfirmDialog
            title={strings.finish.confirmTitle}
            message={strings.finish.confirmMessage}
            confirmLabel={strings.finish.confirmLabel}
            cancelLabel={strings.finish.cancelLabel}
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
  const strings = useStrings();
  return (
    <div class="actions preview-actions">
      <TextButton label={strings.preview.backLabel} onClick={onBack} />
      {isPresent(exportServices)
        ? (
          <TextButton
            label={strings.preview.exportLabel}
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
          <p class="preview-feedback field-error" role={ARIA_ROLE.alert}>
            <CvText text={exportRun.error} />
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
      {photoMissing ? <PhotoMissingNotice /> : null}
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
