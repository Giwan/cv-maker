import type {
  PreviewPanelView,
  PreviewPanelVisibility,
} from "../types/ui/panels.ts";
import type { PreviewOverlayInput } from "../types/ui/preview.ts";

export const INITIAL_PREVIEW_PANEL_VISIBILITY: PreviewPanelVisibility = {
  overlayOpen: false,
  hiddenOnWide: false,
};

export function isPreviewPanelOpen(view: PreviewPanelView): boolean {
  if (!view.available) return false;
  return view.wide ? !view.hiddenOnWide : view.overlayOpen;
}

export function isOverlayPreviewOpen(
  { open, wide }: PreviewOverlayInput,
): boolean {
  return open && !wide;
}

export function isPreviewPanelToggleVisible(view: PreviewPanelView): boolean {
  if (!view.available) return false;
  return !view.wide || view.hiddenOnWide;
}

function withOverlayOpen(
  current: PreviewPanelVisibility,
  overlayOpen: boolean,
): PreviewPanelVisibility {
  if (current.overlayOpen === overlayOpen) return current;
  return { ...current, overlayOpen };
}

function withHiddenOnWide(
  current: PreviewPanelVisibility,
  hiddenOnWide: boolean,
): PreviewPanelVisibility {
  if (current.hiddenOnWide === hiddenOnWide) return current;
  return { ...current, hiddenOnWide };
}

export function toggledPreviewPanelVisibility(
  current: PreviewPanelVisibility,
  wide: boolean,
): PreviewPanelVisibility {
  return wide
    ? withHiddenOnWide(current, !current.hiddenOnWide)
    : withOverlayOpen(current, !current.overlayOpen);
}

export function closedPreviewPanelVisibility(
  current: PreviewPanelVisibility,
  wide: boolean,
): PreviewPanelVisibility {
  return wide
    ? withHiddenOnWide(current, true)
    : withOverlayOpen(current, false);
}
