import type { Column, HeaderText, PhotoBox, Rect } from "../types/pdf.ts";
import { A4 } from "./theme.ts";

export const BAND_HEIGHT = 118;

export const SLIM_BAND_HEIGHT = 42;

export const SIDEBAR_WIDTH = 184;

export const SIDEBAR_PADDING = 20;

export const COLUMN_GAP = 20;

export const RIGHT_MARGIN = 40;

export const BOTTOM_MARGIN = 60;

export const PHOTO_SIZE = 84;
export const PHOTO_RING_WIDTH = 3;

export const HEADER_INDENT = 0;

export const LEFT_COLUMN: Column = {
  x: SIDEBAR_PADDING,
  width: SIDEBAR_WIDTH - 2 * SIDEBAR_PADDING,
};

export const RIGHT_COLUMN: Column = {
  x: SIDEBAR_WIDTH + COLUMN_GAP,
  width: A4.width - SIDEBAR_WIDTH - COLUMN_GAP - RIGHT_MARGIN,
};

export function bandRect(height: number): Rect {
  return { x: 0, y: A4.height - height, width: A4.width, height };
}

export function sidebarRect(bandHeight: number): Rect {
  return {
    x: 0,
    y: 0,
    width: SIDEBAR_WIDTH,
    height: A4.height - bandHeight,
  };
}

export function photoBox(): PhotoBox {
  const bandBottom = A4.height - BAND_HEIGHT;
  return {
    x: (SIDEBAR_WIDTH - PHOTO_SIZE) / 2,
    y: bandBottom + (BAND_HEIGHT - PHOTO_SIZE) / 2,
    size: PHOTO_SIZE,
  };
}

export function headerText(): HeaderText {
  return {
    x: RIGHT_COLUMN.x + HEADER_INDENT,
    nameY: A4.height - 56,
    titleY: A4.height - 80,
  };
}

export function contentTop(): number {
  return A4.height - BAND_HEIGHT - 28;
}
