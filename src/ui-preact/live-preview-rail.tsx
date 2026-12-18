import { CLOSE_ICON_PATH } from "../constants/icons.ts";
import { PREVIEW_RAIL_ID } from "../constants/preview.ts";
import { ARIA_ROLE, BUTTON_CLASS } from "../constants/ui.ts";
import { hasMessage, isPresent } from "../guards.ts";
import type { UiStrings } from "../types/locale.ts";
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
  const strings = useStrings();
  const status = useLivePreviewStatus({
    active: open,
    concept,
    preview,
    strings,
  });
  useEscapeClose({
    active: isOverlayPreviewOpen({ open, wide }),
    onClose: onRequestClose,
  });

  return (
    <aside
      id={PREVIEW_RAIL_ID}
      class={railClass(open)}
      aria-label={strings.preview.railLabel}
      ref={panelRef}
    >
      <div class="preview-rail__head">
        <h2 class="preview-rail__title">{strings.preview.railLabel}</h2>
        <span class="preview-rail__size">{strings.preview.railSizeLabel}</span>
        <TextButton
          className={`${BUTTON_CLASS.text} preview-rail__close`}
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
  );
}
