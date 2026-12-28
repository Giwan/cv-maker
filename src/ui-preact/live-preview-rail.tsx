import { CLOSE_ICON_PATH } from "../constants/icons.ts";
import {
  PREVIEW_RAIL_ID,
  PREVIEW_RAIL_WIDTH_PROPERTY,
} from "../constants/preview.ts";
import { WEBKIT_TABINDEX } from "../constants/fields.ts";
import { ARIA_ORIENTATION, ARIA_ROLE } from "../constants/ui.ts";
import { hasMessage, isPresent } from "../guards.ts";
import type { UiStrings } from "../types/locale.ts";
import type {
  LivePreviewRailProps,
  LivePreviewStatus,
  LivePreviewStatusProps,
  PreviewOverlayInput,
  PreviewRailSeparatorProps,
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
import { usePreviewRailSize } from "./use-preview-rail-size.ts";
import { isOverlayPreviewOpen } from "./preview-panel-state.ts";
import { useStrings } from "./locale-context.ts";

function stageHintText(
  status: LivePreviewStatus,
  strings: UiStrings,
): string {
  if (status.pending) return strings.preview.loadingText;
  if (hasMessage(status.error)) {
    return strings.preview.errorText(status.error);
  }
  return strings.preview.railEmptyText;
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
  const strings = useStrings();
  return (
    <div class="preview-rail__stage">
      {isPresent(status.objectUrl)
        ? (
          <iframe
            class="preview-rail__frame"
            src={status.objectUrl}
            title={strings.preview.frameTitle}
          />
        )
        : (
          <p class="preview-rail__hint" role={stageHintRole(status)}>
            <CvText text={stageHintText(status, strings)} />
          </p>
        )}
    </div>
  );
}

function PreviewRailError({ status }: LivePreviewStatusProps) {
  const strings = useStrings();
  if (!hasPreviewWithError(status)) return null;
  return (
    <p class="preview-rail__error" role={ARIA_ROLE.alert}>
      <CvText text={strings.preview.errorText(status.error)} />
    </p>
  );
}

function isResizableRail({ open, wide }: PreviewOverlayInput): boolean {
  return open && wide;
}

function railWidthStyle(width: number) {
  return { [PREVIEW_RAIL_WIDTH_PROPERTY]: `${width}px` };
}

function PreviewRailSeparator(
  { size, label, visible }: PreviewRailSeparatorProps,
) {
  if (!visible) return null;
  return (
    <div
      class="preview-rail__resize"
      role={ARIA_ROLE.separator}
      aria-orientation={ARIA_ORIENTATION.vertical}
      aria-valuemin={size.bounds.min}
      aria-valuemax={size.bounds.max}
      aria-valuenow={size.width}
      aria-label={label}
      tabindex={WEBKIT_TABINDEX}
      ref={size.separatorRef}
      onPointerDown={size.beginResize}
      onKeyDown={size.resizeKeyDown}
    />
  );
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
    panelKeyDown,
  }: LivePreviewRailProps,
) {
  const strings = useStrings();
  const status = useLivePreviewStatus({
    active: open,
    concept,
    preview,
    strings,
  });
  const size = usePreviewRailSize();
  useEscapeClose({
    active: isOverlayPreviewOpen({ open, wide }),
    onClose: onRequestClose,
  });

  return (
    <>
      <PreviewRailSeparator
        size={size}
        label={strings.preview.railResizeLabel}
        visible={isResizableRail({ open, wide })}
      />
      <aside
        id={PREVIEW_RAIL_ID}
        class={railClass(open)}
        aria-label={strings.preview.railLabel}
        ref={panelRef}
        onKeyDown={panelKeyDown}
        style={railWidthStyle(size.width)}
      >
        <div class="preview-rail__head">
          <h2 class="preview-rail__title">{strings.preview.railLabel}</h2>
          <span class="preview-rail__size">
            {strings.preview.railSizeLabel}
          </span>
          <TextButton
            className="preview-rail__close"
            iconPath={CLOSE_ICON_PATH}
            iconSize={18}
            label=""
            ariaLabel={strings.preview.railCloseLabel}
            buttonRef={closeRef}
            onClick={onRequestClose}
          />
        </div>
        <PreviewStage status={status} />
        <PreviewRailError status={status} />
      </aside>
    </>
  );
}
