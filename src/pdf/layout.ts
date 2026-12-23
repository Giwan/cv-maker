import type { Column, HeaderText, PhotoBox, Rect } from "../types/pdf.ts";
import type { TemplateTheme } from "../types/template.ts";
import { isSidebarRight } from "./templates/sidebar-side.ts";
import { A4 } from "./theme.ts";

export const SLIM_BAND_HEIGHT = 42;

export const SLIM_NAME_DROP = 27;

export const SLIM_CONTENT_GAP = 28;

export const SIDEBAR_WIDTH = 184;

export const SIDEBAR_PADDING = 20;

export const COLUMN_GAP = 20;

export const RIGHT_MARGIN = 40;

export const BOTTOM_MARGIN = 60;

export const PHOTO_SIZE = 84;
export const PHOTO_RING_WIDTH = 3;

export const HEADER_INDENT = 0;

export const ITEM_GAP = 6;

export const CONTACT_ITEM_GAP = 10;

export const CERTIFICATE_ITEM_GAP = 10;

export const POSITION_GAP = 6;

export const WORK_ENTRY_GAP = 19;

export const EDUCATION_ENTRY_GAP = 12;

export const SECTION_GAP = 28;

export const KEEP_TOGETHER = {
  bullet: 16,
  language: 18,
  certificate: 16,
  summary: 60,
  sectionStart: 40,
  workEntry: 70,
  educationEntry: 55,
} as const;

export const SIDEBAR_SECTION_GAP = 22;

const MAIN_COLUMN_WIDTH = A4.width - SIDEBAR_WIDTH - COLUMN_GAP - RIGHT_MARGIN;

const CONTENT_GAP = 38;

const HEADER_NAME_RISE = 3;

const HEADER_TITLE_DROP = 24;

function sidebarX(theme: TemplateTheme): number {
  return isSidebarRight(theme) ? A4.width - SIDEBAR_WIDTH : 0;
}

export function sidebarColumn(theme: TemplateTheme): Column {
  return {
    x: sidebarX(theme) + SIDEBAR_PADDING,
    width: SIDEBAR_WIDTH - 2 * SIDEBAR_PADDING,
  };
}

export function mainColumn(theme: TemplateTheme): Column {
  return {
    x: isSidebarRight(theme) ? RIGHT_MARGIN : SIDEBAR_WIDTH + COLUMN_GAP,
    width: MAIN_COLUMN_WIDTH,
  };
}

export function bandRect(height: number): Rect {
  return { x: 0, y: A4.height - height, width: A4.width, height };
}

export function sidebarRect(theme: TemplateTheme, bandHeight: number): Rect {
  return {
    x: sidebarX(theme),
    y: 0,
    width: SIDEBAR_WIDTH,
    height: A4.height - bandHeight,
  };
}

export function photoBox(theme: TemplateTheme): PhotoBox {
  const bandBottom = A4.height - theme.bandHeight;
  return {
    x: sidebarX(theme) + (SIDEBAR_WIDTH - PHOTO_SIZE) / 2,
    y: bandBottom + (theme.bandHeight - PHOTO_SIZE) / 2,
    size: PHOTO_SIZE,
  };
}

export function headerText(theme: TemplateTheme): HeaderText {
  const nameY = A4.height - theme.bandHeight / 2 + HEADER_NAME_RISE;
  return {
    x: mainColumn(theme).x + HEADER_INDENT,
    nameY,
    titleY: nameY - HEADER_TITLE_DROP,
  };
}

export function contentTop(theme: TemplateTheme): number {
  return A4.height - theme.bandHeight - CONTENT_GAP;
}
