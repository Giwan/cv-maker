import { useEffect, useRef, useState } from "preact/hooks";
import { MIME_PDF } from "../constants/media.ts";
import {
  PREVIEW_FRAME_TITLE,
  PREVIEW_LOADING_TEXT,
  PREVIEW_RAIL_CLOSE_LABEL,
  PREVIEW_RAIL_DEBOUNCE_MS,
  PREVIEW_RAIL_EMPTY_TEXT,
  PREVIEW_RAIL_ID,
  PREVIEW_RAIL_LABEL,
  PREVIEW_RAIL_SIZE_LABEL,
  PREVIEW_RAIL_WIDE_QUERY,
  previewErrorText,
} from "../constants/preview.ts";
import { CLOSE_ICON_PATH, DIALOG_KEY } from "../constants/ui.ts";
import { isEmpty, isPresent } from "../guards.ts";
import type { PreviewServices } from "../types/ui/preview.ts";
import type {
  LivePreviewRailProps,
  LivePreviewStatus,
  LivePreviewUrlRef,
} from "../types/ui/preview.ts";
import { errorMessage } from "./use-pdf-export.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useMediaQuery } from "./use-media-query.ts";

const EMPTY_STATUS: LivePreviewStatus = {
  objectUrl: null,
  pending: false,
  error: null,
};

function releaseUrl(preview: PreviewServices, holder: LivePreviewUrlRef): void {
  const url = holder.current;
  holder.current = null;
  if (isPresent(url)) preview.urls.revoke(url);
}

function adoptUrl(
  preview: PreviewServices,
  holder: LivePreviewUrlRef,
  next: string,
): void {
  releaseUrl(preview, holder);
  holder.current = next;
}

function stageHintText(status: LivePreviewStatus): string {
  if (status.pending) return PREVIEW_LOADING_TEXT;
  if (isPresent(status.error)) return previewErrorText(status.error);
  return PREVIEW_RAIL_EMPTY_TEXT;
}

function stageHintRole(status: LivePreviewStatus): "alert" | "status" {
  return isPresent(status.error) && !status.pending ? "alert" : "status";
}

function railClass(open: boolean): string {
  return open ? "preview-rail preview-rail--open" : "preview-rail";
}

function PreviewStage({ status }: { status: LivePreviewStatus }) {
  return (
    <div class="preview-rail__stage">
      {isPresent(status.objectUrl)
        ? (
          <iframe
            class="preview-rail__frame"
            src={status.objectUrl}
            title={PREVIEW_FRAME_TITLE}
          />
        )
        : (
          <p class="preview-rail__hint" role={stageHintRole(status)}>
            {stageHintText(status)}
          </p>
        )}
    </div>
  );
}

function PreviewRailError({ status }: { status: LivePreviewStatus }) {
  if (!isPresent(status.objectUrl) || !isPresent(status.error)) return null;
  return (
    <p class="preview-rail__error" role="alert">
      {previewErrorText(status.error)}
    </p>
  );
}

export function LivePreviewRail(
  { concept, preview, open, onRequestClose }: LivePreviewRailProps,
) {
  const wide = useMediaQuery(PREVIEW_RAIL_WIDE_QUERY);
  const [status, setStatus] = useState<LivePreviewStatus>(EMPTY_STATUS);
  const urlRef = useRef<string | null>(null);
  const active = open;

  useEffect(() => {
    if (!active || !isPresent(concept) || isEmpty(concept.answers)) {
      releaseUrl(preview, urlRef);
      setStatus(EMPTY_STATUS);
      return;
    }
    let cancelled = false;
    setStatus((current) => ({ ...current, pending: true, error: null }));
    const timer = setTimeout(() => {
      preview.port.render(concept).then((result) => {
        if (cancelled) return;
        const objectUrl = preview.urls.create(result.bytes, MIME_PDF);
        adoptUrl(preview, urlRef, objectUrl);
        setStatus({ objectUrl, pending: false, error: null });
      }).catch((cause) => {
        if (cancelled) return;
        setStatus((current) => ({
          ...current,
          pending: false,
          error: errorMessage(cause),
        }));
      });
    }, PREVIEW_RAIL_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [concept, preview, active]);

  useEffect(() => {
    return () => releaseUrl(preview, urlRef);
  }, [preview]);

  useEffect(() => {
    if (!open || wide) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === DIALOG_KEY.escape) onRequestClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, wide, onRequestClose]);

  return (
    <aside
      id={PREVIEW_RAIL_ID}
      class={railClass(open)}
      aria-label={PREVIEW_RAIL_LABEL}
    >
      <div class="preview-rail__head">
        <h2 class="preview-rail__title">{PREVIEW_RAIL_LABEL}</h2>
        <span class="preview-rail__size">{PREVIEW_RAIL_SIZE_LABEL}</span>
        <TextButton
          className="preview-rail__close"
          iconPath={CLOSE_ICON_PATH}
          iconSize={18}
          label=""
          ariaLabel={PREVIEW_RAIL_CLOSE_LABEL}
          onClick={onRequestClose}
        />
      </div>
      <PreviewStage status={status} />
      <PreviewRailError status={status} />
    </aside>
  );
}
