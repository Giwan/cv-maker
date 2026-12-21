import {
  PREVIEW_RAIL_DEFAULT_WIDTH_PX,
  PREVIEW_RAIL_KEY_STEP_PX,
  PREVIEW_RAIL_MAX_WIDTH_PX,
  PREVIEW_RAIL_MIN_WIDTH_PX,
  PREVIEW_RAIL_SHELL_RESERVE_PX,
} from "../constants/preview.ts";
import { ARROW_KEY } from "../constants/ui.ts";
import { isPresent, orElse } from "../guards.ts";
import type {
  PreviewRailDrag,
  PreviewRailWidthBounds,
  PreviewRailWidthInput,
} from "../types/ui/preview.ts";

export function previewRailWidthBounds(
  viewportWidth: number,
): PreviewRailWidthBounds {
  const room = viewportWidth - PREVIEW_RAIL_SHELL_RESERVE_PX;
  return {
    min: PREVIEW_RAIL_MIN_WIDTH_PX,
    max: Math.max(
      PREVIEW_RAIL_MIN_WIDTH_PX,
      Math.min(PREVIEW_RAIL_MAX_WIDTH_PX, room),
    ),
  };
}

function clampWidth(
  width: number,
  bounds: PreviewRailWidthBounds,
): number {
  return Math.min(Math.max(width, bounds.min), bounds.max);
}

export function clampPreviewRailWidth(
  width: number,
  viewportWidth: number,
): number {
  return clampWidth(width, previewRailWidthBounds(viewportWidth));
}

export function previewRailWidth(
  { preferred, viewportWidth }: PreviewRailWidthInput,
): number {
  return clampPreviewRailWidth(
    orElse(preferred, PREVIEW_RAIL_DEFAULT_WIDTH_PX),
    viewportWidth,
  );
}

export function draggedPreviewRailWidth(
  { startClientX, startWidth }: PreviewRailDrag,
  clientX: number,
  viewportWidth: number,
): number {
  return clampPreviewRailWidth(
    startWidth + (startClientX - clientX),
    viewportWidth,
  );
}

function arrowKeyDelta(key: string): number {
  if (key === ARROW_KEY.left) return PREVIEW_RAIL_KEY_STEP_PX;
  if (key === ARROW_KEY.right) return -PREVIEW_RAIL_KEY_STEP_PX;
  return 0;
}

export function keyboardPreviewRailWidth(
  current: number,
  key: string,
  viewportWidth: number,
): number | null {
  const delta = arrowKeyDelta(key);
  if (delta === 0) return null;
  return clampPreviewRailWidth(current + delta, viewportWidth);
}

export function storedPreviewRailWidth(raw: string | null): number | null {
  if (!isPresent(raw)) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
