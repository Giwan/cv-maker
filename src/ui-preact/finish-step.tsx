import { useEffect, useState } from "preact/hooks";
import {
  CHECK_ICON_PATH,
  EDITOR_DOWNLOAD_ICON_PATH,
  LOCK_ICON_PATH,
  SINGLE_CHECK_ICON_PATH,
} from "../constants/icons.ts";
import { MIME_PDF } from "../constants/media.ts";
import { PREVIEW_STATE } from "../constants/preview.ts";
import { QID } from "../constants/qids.ts";
import { ARIA_ROLE } from "../constants/ui.ts";
import { errorText } from "../locales.ts";
import { hasMessage, isPresent } from "../guards.ts";
import { photoFileName } from "../media.ts";
import type { PhotoPort } from "../types/application.ts";
import type { ConceptFile } from "../types/session.ts";
import type { PreviewRenderState } from "../types/ui/preview.ts";
import type {
  ExportCardProps,
  FinishHeaderProps,
  FinishPreviewAreaProps,
  FinishSidebarProps,
  FinishStepProps,
  PrivacyCardProps,
  ResumeCheckCardProps,
} from "../types/ui/finish.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { CvText } from "./cv-text.tsx";
import { withValue } from "./dom-events.ts";
import { finishActionDisabled, finishGateHint } from "./finish-gate.ts";
import { ListenButton } from "./listen-button.tsx";
import { useStrings } from "./locale-context.ts";
import { Notice } from "./notice.tsx";
import { Card, CardTitle } from "./primitives/card.tsx";
import { Icon } from "./primitives/icon.tsx";
import { Loading } from "./primitives/loading.tsx";
import {
  FilledButton,
  OutlinedButton,
  TextButton,
} from "./primitives/text-button.tsx";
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

function FinishHeader({ title, subtitle }: FinishHeaderProps) {
  useDocumentTitle(title);
  return (
    <header class="finish-header">
      <div class="finish-header__row">
        <ScreenTitle focusKey={title} preventScroll={false}>
          <Icon
            path={CHECK_ICON_PATH}
            size={24}
            className="screen-title__icon"
          />
          <span>
            <CvText text={title} />
          </span>
        </ScreenTitle>
        <ListenButton parts={[title, subtitle]} />
      </div>
      <p class="screen-subtitle">
        <CvText text={subtitle} />
      </p>
    </header>
  );
}

function FinishPreviewArea(
  { objectUrl, pageCount, photoMissing }: FinishPreviewAreaProps,
) {
  const strings = useStrings();
  const fitsOnePage = pageCount === 1;
  return (
    <div class="finish-preview">
      <div class="finish-preview__bar">
        <span class="finish-preview__label">
          <CvText text={strings.finish.finalResumeLabel} />
        </span>
        <span class="finish-preview__badge">
          <CvText text={strings.preview.railSizeLabel} />
        </span>
        {fitsOnePage && (
          <span class="finish-preview__fits">
            <Icon path={SINGLE_CHECK_ICON_PATH} size={16} />
            <CvText text={strings.finish.fitsOnePage} />
          </span>
        )}
      </div>
      {photoMissing && (
        <Notice>
          <p>{strings.preview.photoMissingNotice}</p>
        </Notice>
      )}
      <iframe
        class="finish-preview__frame"
        src={objectUrl}
        title={strings.preview.frameTitle}
      />
    </div>
  );
}

function ExportCard({ exportServices, exportRun }: ExportCardProps) {
  const strings = useStrings();
  if (!isPresent(exportServices)) return null;
  return (
    <Card className="finish-card">
      <CardTitle>{strings.finish.exportTitle}</CardTitle>
      <p class="finish-card__description">
        <CvText text={strings.finish.exportDescription} />
      </p>
      <div class="finish-card__actions">
        <FilledButton
          iconPath={EDITOR_DOWNLOAD_ICON_PATH}
          label={strings.preview.exportLabel}
          disabled={exportRun.busy}
          onClick={exportRun.startExport}
        />
        <OutlinedButton
          label={strings.finish.printLabel}
          onClick={exportRun.startExport}
        />
      </div>
      {hasMessage(exportRun.status) && (
        <p class="finish-card__status" role={ARIA_ROLE.status}>
          <CvText text={exportRun.status} />
        </p>
      )}
      {hasMessage(exportRun.error) && (
        <p class="finish-card__error" role={ARIA_ROLE.alert}>
          <CvText text={exportRun.error} />
        </p>
      )}
    </Card>
  );
}

function ResumeCheckCard(
  { stepCount, pageCount, onEditDetails }: ResumeCheckCardProps,
) {
  const strings = useStrings();
  const completedCount = stepCount - 1;
  const fitsOnePage = pageCount === 1;
  return (
    <Card className="finish-card">
      <CardTitle>{strings.finish.resumeCheckTitle}</CardTitle>
      <ul class="finish-check-list">
        <li class="finish-check-list__item">
          <Icon path={SINGLE_CHECK_ICON_PATH} size={16} />
          <CvText text={strings.finish.allSectionsCompleted(completedCount)} />
        </li>
        {fitsOnePage && (
          <li class="finish-check-list__item finish-check-list__item--ok">
            <Icon path={SINGLE_CHECK_ICON_PATH} size={16} />
            <CvText text={strings.finish.formattedOnePage} />
          </li>
        )}
      </ul>
      <TextButton
        className="finish-card__link"
        label={strings.finish.editDetailsLabel}
        onClick={onEditDetails}
      />
    </Card>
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
        <Icon path={LOCK_ICON_PATH} size={18} className="finish-card__icon" />
        <CvText text={strings.finish.privacyTitle} />
      </CardTitle>
      <p class="finish-card__description">
        <CvText text={strings.finish.privacyDescription} />
      </p>
      <FilledButton
        label={strings.finish.finishAndClearLabel}
        disabled={disabled}
        onClick={withValue(true, setConfirming)}
      />
      {hasMessage(hint) && (
        <p class="finish-card__hint">
          <CvText text={hint} />
        </p>
      )}
      {hasMessage(error) && (
        <p class="finish-card__error" role={ARIA_ROLE.alert}>
          <CvText text={error} />
        </p>
      )}
      {confirming && (
        <ConfirmDialog
          title={strings.finish.confirmTitle}
          message={strings.finish.confirmMessage}
          confirmLabel={strings.finish.confirmLabel}
          cancelLabel={strings.finish.cancelLabel}
          onConfirm={confirmFinish}
          onCancel={withValue(false, setConfirming)}
        />
      )}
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
    onEditDetails,
  }: FinishSidebarProps,
) {
  const strings = useStrings();
  return (
    <aside class="finish-sidebar" aria-label={strings.finish.sidebarLabel}>
      <ExportCard exportServices={exportServices} exportRun={exportRun} />
      <ResumeCheckCard
        stepCount={stepCount}
        pageCount={pageCount}
        onEditDetails={onEditDetails}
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
    onEditDetails,
  }: {
    objectUrl: string;
    pageCount: number;
    concept: ConceptFile;
    exportServices: FinishStepProps["exportServices"];
    exportRun: FinishStepProps["exportRun"];
    finish: FinishStepProps["finish"];
    photoMissing: boolean;
    stepCount: number;
    onEditDetails: () => void;
  },
) {
  const strings = useStrings();
  return (
    <div class="finish-step">
      <FinishHeader
        title={strings.finish.title}
        subtitle={strings.finish.subtitle}
      />
      <div class="finish-step__body">
        <FinishPreviewArea
          objectUrl={objectUrl}
          pageCount={pageCount}
          photoMissing={photoMissing}
        />
        <FinishSidebar
          concept={concept}
          exportServices={exportServices}
          exportRun={exportRun}
          finish={finish}
          stepCount={stepCount}
          pageCount={pageCount}
          onEditDetails={onEditDetails}
        />
      </div>
    </div>
  );
}

function FinishError(
  { message, onBack }: { message: string; onBack: () => void },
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
    onEditDetails,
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
        onEditDetails={onEditDetails}
      />
    );
  }
  if (isFailed(state)) {
    return <FinishError message={state.message} onBack={onBack} />;
  }
  return <Loading>{strings.preview.loadingText}</Loading>;
}
