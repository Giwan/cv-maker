import { CLOSE_ICON_PATH } from "../constants/icons.ts";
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
import { ARIA_ROLE, BUTTON_CLASS } from "../constants/ui.ts";
import { hasMessage, isPresent } from "../guards.ts";
import type {
  LivePreviewRailProps,
  LivePreviewStatus,
  LivePreviewStatusProps,
  PreviewOverlayInput,
} from "../types/ui/preview.ts";
import type { AriaAlertStatusRole } from "../types/ui/primitives.ts";
import {
  hasPreviewWithError,
  hasVisibleLivePreviewError,
} from "./live-preview-status.ts";
import { CvText } from "./cv-text.tsx";
import { TextButton } from "./primitives/text-button.tsx";
import { useEscapeClose } from "./use-escape-close.ts";
import { useLivePreviewStatus } from "./use-live-preview-status.ts";

function stageHintText(status: LivePreviewStatus): string {
  if (status.pending) return PREVIEW_LOADING_TEXT;
  if (hasMessage(status.error)) return previewErrorText(status.error);
  return PREVIEW_RAIL_EMPTY_TEXT;
}

function stageHintRole(status: LivePreviewStatus): AriaAlertStatusRole {
  return hasVisibleLivePreviewError(status)
    ? ARIA_ROLE.alert
    : ARIA_ROLE.status;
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
            <CvText text={stageHintText(status)} />
          </p>
        )}
    </div>
  );
}

function PreviewRailError({ status }: LivePreviewStatusProps) {
  if (!hasPreviewWithError(status)) return null;
  return (
    <p class="preview-rail__error" role={ARIA_ROLE.alert}>
      <CvText text={previewErrorText(status.error)} />
    </p>
  );
}

function isOverlayPreviewOpen({ open, wide }: PreviewOverlayInput): boolean {
  return open && !wide;
}

export function LivePreviewRail(
  {
    concept,
    preview,
    open,
    wide,
    panelRef,
    closeRef,
    onRequestClose,
  }: LivePreviewRailProps,
) {
  const status = useLivePreviewStatus({ active: open, concept, preview });
  useEscapeClose({
    active: isOverlayPreviewOpen({ open, wide }),
    onClose: onRequestClose,
  });

  return (
    <aside
      id={PREVIEW_RAIL_ID}
      class={railClass(open)}
      aria-label={PREVIEW_RAIL_LABEL}
      ref={panelRef}
    >
      <div class="preview-rail__head">
        <h2 class="preview-rail__title">{PREVIEW_RAIL_LABEL}</h2>
        <span class="preview-rail__size">{PREVIEW_RAIL_SIZE_LABEL}</span>
        <TextButton
          className={`${BUTTON_CLASS.text} preview-rail__close`}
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
