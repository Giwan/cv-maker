import type { PDFPage } from "pdf-lib";
import { HEADER_STYLE } from "../constants/pdf.ts";
import { isEmpty, isPresent } from "../guards.ts";
import type { Ctx, HeaderStyle } from "../types/pdf.ts";
import {
  BAND_HEIGHT,
  bandRect,
  contentTop,
  headerText,
  PHOTO_RING_WIDTH,
  photoBox,
  SIDEBAR_PADDING,
  sidebarRect,
  SLIM_BAND_HEIGHT,
} from "./layout.ts";
import { drawRoundPhoto } from "./photo.ts";
import { A4, LABEL, NAVY, SIDEBAR, WHITE } from "./theme.ts";
import { text } from "./text.ts";

function drawSidebarBackground(page: PDFPage, bandHeight: number): void {
  page.drawRectangle({ ...sidebarRect(bandHeight), color: SIDEBAR });
}

function drawBand(page: PDFPage, height: number): void {
  page.drawRectangle({ ...bandRect(height), color: NAVY });
}

function drawHeaderPhoto(ctx: Ctx): void {
  if (!isPresent(ctx.photo)) return;
  drawRoundPhoto(ctx.page, ctx.photo, photoBox(), {
    ringWidth: PHOTO_RING_WIDTH,
  });
}

function drawFullHeaderText(ctx: Ctx): void {
  const { x, nameY, titleY } = headerText();
  ctx.page.drawText(ctx.name.toUpperCase(), {
    x,
    y: nameY,
    size: 22,
    font: ctx.fonts.bold,
    color: WHITE,
  });
  const label = text(ctx.resume.basics.label);
  if (isEmpty(label)) return;
  ctx.page.drawText(label.toUpperCase(), {
    x,
    y: titleY,
    size: 10,
    font: ctx.fonts.regular,
    color: LABEL,
  });
}

function drawSlimHeaderText(ctx: Ctx): void {
  ctx.page.drawText(ctx.name, {
    x: SIDEBAR_PADDING,
    y: A4.height - 27,
    size: 12,
    font: ctx.fonts.bold,
    color: WHITE,
  });
}

function isFullHeader(style: HeaderStyle): boolean {
  return style === HEADER_STYLE.full;
}

export function drawPageChrome(ctx: Ctx, style: HeaderStyle): void {
  const bandHeight = isFullHeader(style) ? BAND_HEIGHT : SLIM_BAND_HEIGHT;
  drawSidebarBackground(ctx.page, bandHeight);
  drawBand(ctx.page, bandHeight);
  if (isFullHeader(style)) {
    drawHeaderPhoto(ctx);
    drawFullHeaderText(ctx);
    ctx.y = contentTop();
    return;
  }
  drawSlimHeaderText(ctx);
  ctx.y = A4.height - SLIM_BAND_HEIGHT - 28;
}
