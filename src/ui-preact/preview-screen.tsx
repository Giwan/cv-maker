import { useEffect, useState } from "preact/hooks";
import { MIME_PDF } from "../constants/media.ts";
import {
  PREVIEW_BACK_LABEL,
  PREVIEW_ERROR_BACK_LABEL,
  PREVIEW_FRAME_TITLE,
  PREVIEW_LOADING_TEXT,
  PREVIEW_STATE,
  previewErrorText,
} from "../constants/preview.ts";
import { isError, isPresent } from "../guards.ts";
import type {
  PreviewRenderState,
  PreviewScreenProps,
} from "../types/ui/preview.ts";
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

function PreviewReady(
  { objectUrl, pageCount, onBack }: {
    objectUrl: string;
    pageCount: number;
    onBack: () => void;
  },
) {
  return (
    <>
      <PageNotice pageCount={pageCount} />
      <iframe
        class="preview-frame"
        src={objectUrl}
        title={PREVIEW_FRAME_TITLE}
      />
      <div class="actions">
        <TextButton label={PREVIEW_BACK_LABEL} onClick={onBack} />
      </div>
    </>
  );
}

export function PreviewScreen(
  { concept, preview, onBack }: PreviewScreenProps,
) {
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
        onBack={onBack}
      />
    );
  }
  if (isFailed(state)) {
    return <PreviewError message={state.message} onBack={onBack} />;
  }
  return <PreviewLoading />;
}
