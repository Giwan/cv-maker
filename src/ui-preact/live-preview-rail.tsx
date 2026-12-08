import { useRef } from "preact/hooks";
import {
  PREVIEW_FRAME_TITLE,
  PREVIEW_LOADING_TEXT,
  PREVIEW_RAIL_CLOSE_LABEL,
  PREVIEW_RAIL_EMPTY_TEXT,
  PREVIEW_RAIL_ID,
  PREVIEW_RAIL_LABEL,
  PREVIEW_RAIL_SIZE_LABEL,
  previewErrorText,
} from "../constants/preview.ts";
import { CLOSE_ICON_PATH } from "../constants/ui.ts";
import { hasMessage, isPresent } from "../guards.ts";
import type {
  LivePreviewRailProps,
  LivePreviewStatus,
  LivePreviewStatusProps,
  PreviewOverlayInput,
} from "../types/ui/preview.ts";
import {
  hasPreviewWithError,
  hasVisibleLivePreviewError,
} from "./live-preview-status.ts";
import { TextButton } from "./primitives/text-button.tsx";
import { useEscapeClose } from "./use-escape-close.ts";
import { useFocusFollow } from "./use-focus-follow.ts";
import { useLivePreviewStatus } from "./use-live-preview-status.ts";

function stageHintText(status: LivePreviewStatus): string {
  if (status.pending) return PREVIEW_LOADING_TEXT;
  if (hasMessage(status.error)) return previewErrorText(status.error);
  return PREVIEW_RAIL_EMPTY_TEXT;
}

function stageHintRole(status: LivePreviewStatus): "alert" | "status" {
  return hasVisibleLivePreviewError(status) ? "alert" : "status";
}

function railClass(open: boolean): string {
  return open ? "preview-rail preview-rail--open" : "preview-rail";
}

function PreviewStage({ status }: LivePreviewStatusProps) {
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

function PreviewRailError({ status }: LivePreviewStatusProps) {
  if (!hasPreviewWithError(status)) return null;
  return (
    <p class="preview-rail__error" role="alert">
      {previewErrorText(status.error)}
    </p>
  );
}

function isOverlayPreviewOpen({ open, wide }: PreviewOverlayInput): boolean {
  return open && !wide;
}

export function LivePreviewRail(
  { concept, preview, open, wide, onRequestClose }: LivePreviewRailProps,
) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const status = useLivePreviewStatus({ active: open, concept, preview });
  useFocusFollow({
    open: isOverlayPreviewOpen({ open, wide }),
    onOpen: closeRef,
  });
  useEscapeClose({
    active: isOverlayPreviewOpen({ open, wide }),
    onClose: onRequestClose,
  });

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
          buttonRef={closeRef}
          onClick={onRequestClose}
        />
      </div>
      <PreviewStage status={status} />
      <PreviewRailError status={status} />
    </aside>
  );
}
