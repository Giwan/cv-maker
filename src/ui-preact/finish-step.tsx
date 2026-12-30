import { useEffect, useState } from "preact/hooks";
import {
  CHECK_ICON_PATH,
  EDITOR_DOWNLOAD_ICON_PATH,
  LOCK_ICON_PATH,
  TRASH_ICON_PATH,
} from "../constants/icons.ts";
import { MIME_PDF } from "../constants/media.ts";
import { PREVIEW_STATE } from "../constants/preview.ts";
import { QID } from "../constants/qids.ts";
import { ARIA_ROLE } from "../constants/ui.ts";
import { errorText } from "../locales.ts";
import { hasMessage, isPresent } from "../guards.ts";
import { photoFileName } from "../media.ts";
import { pdfFileName, safeFileName } from "../naming.ts";
import type { PhotoPort } from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";
import type { PreviewRenderState } from "../types/ui/preview.ts";
import type {
  CheckListItemProps,
  ClearDetailsDialogProps,
  FinishErrorProps,
  FinishHeaderProps,
  FinishPreviewAreaProps,
  FinishReadyProps,
  FinishSidebarProps,
  FinishStepProps,
  OnePageCheckItemProps,
  PhotoMissingNoticeProps,
  PreviewChromeBarProps,
  PrivacyCardProps,
  PrivacyErrorProps,
  ResumeCheckCardProps,
} from "../types/ui/finish.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { CvText } from "./cv-text.tsx";
import { withValue } from "./dom-events.ts";
import { ExportFeedback } from "./export-feedback.tsx";
import {
  finishActionDisabled,
  finishGateHint,
  privacyBodyText,
} from "./finish-gate.ts";
import { ListenButton } from "./listen-button.tsx";
import { useStrings } from "./locale-context.ts";
import { Notice } from "./notice.tsx";
import { Card, CardTitle } from "./primitives/card.tsx";
import { Icon } from "./primitives/icon.tsx";
import { Loading } from "./primitives/loading.tsx";
import { FilledButton, TextButton } from "./primitives/text-button.tsx";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { useCurrent } from "./use-current.ts";
import { useDocumentTitle } from "./use-document-title.ts";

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

function useFinishRender(
  concept: ConceptFile,
  preview: FinishStepProps["preview"],
): PreviewRenderState {
  const strings = useStrings();
  const stringsRef = useCurrent(strings);
  const [state, setState] = useState<PreviewRenderState>({
    kind: PREVIEW_STATE.rendering,
  });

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

  return state;
}

function previewFileName(concept: ConceptFile): string {
  const name = safeFileName(concept.answers[QID.name]).replace(/ /g, "-");
  return pdfFileName(`CV-${name}`);
}

function FinishHeader({ title }: FinishHeaderProps) {
  useDocumentTitle(title);
  return (
    <header class="finish-header">
      <ScreenTitle focusKey={title} preventScroll={false}>
        <Icon
          path={CHECK_ICON_PATH}
          size={26}
          className="screen-title__icon"
        />
        <span>
          <CvText text={title} />
        </span>
      </ScreenTitle>
      <ListenButton parts={[title]} />
    </header>
  );
}

function PreviewChromeBar(
  { concept, pageCount, onDownload, downloadBusy }: PreviewChromeBarProps,
) {
  const strings = useStrings();
  return (
    <div class="finish-preview__chrome">
      <span class="finish-preview__filename">
        {previewFileName(concept)}
      </span>
      <span class="finish-preview__pages">
        {strings.finish.previewPageLabel(1, pageCount)}
      </span>
      <button
        type="button"
        class="finish-preview__download"
        aria-label={strings.finish.previewDownloadLabel}
        disabled={downloadBusy}
        onClick={onDownload}
      >
        <Icon path={EDITOR_DOWNLOAD_ICON_PATH} size={16} />
      </button>
    </div>
  );
}

function PhotoMissingNotice({ photoMissing }: PhotoMissingNoticeProps) {
  const strings = useStrings();
  if (!photoMissing) return null;
  return (
    <Notice>
      <p>{strings.preview.photoMissingNotice}</p>
    </Notice>
  );
}

function FinishPreviewArea(
  { concept, objectUrl, pageCount, photoMissing, onDownload, downloadBusy }:
    FinishPreviewAreaProps,
) {
  const strings = useStrings();
  return (
    <div class="finish-preview">
      <PreviewChromeBar
        concept={concept}
        pageCount={pageCount}
        onDownload={onDownload}
        downloadBusy={downloadBusy}
      />
      <PhotoMissingNotice photoMissing={photoMissing} />
      <iframe
        class="finish-preview__frame"
        src={objectUrl}
        title={strings.preview.frameTitle}
      />
    </div>
  );
}

function fitsOnePage(pageCount: number): boolean {
  return pageCount === 1;
}

function CheckListItem({ text }: CheckListItemProps) {
  return (
    <li class="finish-check-list__item">
      <Icon path={CHECK_ICON_PATH} size={16} />
      <CvText text={text} />
    </li>
  );
}

function OnePageCheckItem({ pageCount }: OnePageCheckItemProps) {
  const strings = useStrings();
  if (!fitsOnePage(pageCount)) return null;
  return <CheckListItem text={strings.finish.formattedOnePage} />;
}

function ResumeCheckCard(
  { stepCount, pageCount }: ResumeCheckCardProps,
) {
  const strings = useStrings();
  const completedCount = stepCount - 1;
  return (
    <Card className="finish-card finish-card--tinted">
      <CardTitle>{strings.finish.resumeCheckTitle}</CardTitle>
      <ul class="finish-check-list">
        <CheckListItem
          text={strings.finish.allSectionsCompleted(completedCount)}
        />
        <OnePageCheckItem pageCount={pageCount} />
      </ul>
    </Card>
  );
}

function PrivacyError({ error }: PrivacyErrorProps) {
  if (!hasMessage(error)) return null;
  return (
    <p class="finish-card__error" role={ARIA_ROLE.alert}>
      <CvText text={error} />
    </p>
  );
}

function ClearDetailsDialog(
  { confirming, onConfirm, onCancel }: ClearDetailsDialogProps,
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

function PrivacyCard(
  { concept, exportServices, finish }: PrivacyCardProps,
) {
  const strings = useStrings();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!isPresent(finish)) return null;

  const hint = finishGateHint(concept, exportServices, strings);
  const disabled = finishActionDisabled(busy, hint);
  const body = privacyBodyText(hint, strings);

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
    <Card className="finish-card">
      <CardTitle>
        <Icon path={LOCK_ICON_PATH} size={17} className="finish-card__icon" />
        <CvText text={strings.finish.privacyTitle} />
      </CardTitle>
      <p class="finish-card__description">
        <CvText text={body} />
      </p>
      <FilledButton
        className="finish-card__clear"
        iconPath={TRASH_ICON_PATH}
        iconSize={17}
        label={strings.finish.finishAndClearLabel}
        disabled={disabled}
        onClick={withValue(true, setConfirming)}
      />
      <PrivacyError error={error} />
      <ClearDetailsDialog
        confirming={confirming}
        onConfirm={confirmFinish}
        onCancel={withValue(false, setConfirming)}
      />
    </Card>
  );
}

function FinishSidebar(
  {
    concept,
    exportServices,
    exportRun,
    finish,
    stepCount,
    pageCount,
  }: FinishSidebarProps,
) {
  const strings = useStrings();
  return (
    <aside class="finish-sidebar" aria-label={strings.finish.sidebarLabel}>
      <ExportFeedback exportRun={exportRun} />
      <ResumeCheckCard
        stepCount={stepCount}
        pageCount={pageCount}
      />
      <PrivacyCard
        concept={concept}
        exportServices={exportServices}
        finish={finish}
      />
    </aside>
  );
}

function FinishReady(
  {
    objectUrl,
    pageCount,
    concept,
    exportServices,
    exportRun,
    finish,
    photoMissing,
    stepCount,
  }: FinishReadyProps,
) {
  const strings = useStrings();
  return (
    <div class="finish-step">
      <FinishHeader title={strings.finish.title} />
      <div class="finish-step__body">
        <FinishPreviewArea
          concept={concept}
          objectUrl={objectUrl}
          pageCount={pageCount}
          photoMissing={photoMissing}
          onDownload={exportRun.startExport}
          downloadBusy={exportRun.busy}
        />
        <FinishSidebar
          concept={concept}
          exportServices={exportServices}
          exportRun={exportRun}
          finish={finish}
          stepCount={stepCount}
          pageCount={pageCount}
        />
      </div>
    </div>
  );
}

function FinishError(
  { message, onBack }: FinishErrorProps,
) {
  const strings = useStrings();
  return (
    <div class="finish-step">
      <Notice>
        <p>
          <CvText text={strings.preview.errorText(message)} />
        </p>
      </Notice>
      <TextButton label={strings.preview.errorBackLabel} onClick={onBack} />
    </div>
  );
}

export function FinishStep(
  {
    concept,
    preview,
    exportServices,
    exportRun,
    finish,
    photoPort,
    stepCount,
    onBack,
  }: FinishStepProps,
) {
  const strings = useStrings();
  const state = useFinishRender(concept, preview);
  const photoMissing = usePhotoMissing(concept, photoPort);

  if (isReady(state)) {
    return (
      <FinishReady
        objectUrl={state.objectUrl}
        pageCount={state.pageCount}
        concept={concept}
        exportServices={exportServices}
        exportRun={exportRun}
        finish={finish}
        photoMissing={photoMissing}
        stepCount={stepCount}
      />
    );
  }
  if (isFailed(state)) {
    return <FinishError message={state.message} onBack={onBack} />;
  }
  return <Loading>{strings.preview.loadingText}</Loading>;
}
