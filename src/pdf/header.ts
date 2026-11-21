/**
 * Alles wat bovenaan een pagina staat: de grijze zijbalk, de donkerblauwe band,
 * de ronde foto en de naam met functietitel.
 */

import type { PDFPage } from "pdf-lib";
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

/** De grijze kolom links, vanaf de band tot de onderkant van de pagina. */
function drawSidebarBackground(page: PDFPage, bandHeight: number): void {
  page.drawRectangle({ ...sidebarRect(bandHeight), color: SIDEBAR });
}

/** De donkerblauwe band over de volle breedte. */
function drawBand(page: PDFPage, height: number): void {
  page.drawRectangle({ ...bandRect(height), color: NAVY });
}

/** De ronde foto, horizontaal in de zijbalk en verticaal in de band. */
function drawHeaderPhoto(ctx: Ctx): void {
  if (!ctx.photo) return;
  drawRoundPhoto(ctx.page, ctx.photo, photoBox(), {
    ringWidth: PHOTO_RING_WIDTH,
  });
}

/** Naam en functietitel, links uitgelijnd met de rechterkolom. */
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
  if (!label) return;
  ctx.page.drawText(label.toUpperCase(), {
    x,
    y: titleY,
    size: 10,
    font: ctx.fonts.regular,
    color: LABEL,
  });
}

/** Dunne band met alleen de naam, voor vervolgpagina's. */
function drawSlimHeaderText(ctx: Ctx): void {
  ctx.page.drawText(ctx.name, {
    x: SIDEBAR_PADDING,
    y: A4.height - 27,
    size: 12,
    font: ctx.fonts.bold,
    color: WHITE,
  });
}

/**
 * Tekent de vaste opmaak van een pagina en zet de cursor op de eerste regel.
 * `full` is de eerste pagina, `slim` een vervolgpagina.
 */
export function drawPageChrome(ctx: Ctx, style: HeaderStyle): void {
  const bandHeight = style === "full" ? BAND_HEIGHT : SLIM_BAND_HEIGHT;
  drawSidebarBackground(ctx.page, bandHeight);
  drawBand(ctx.page, bandHeight);
  if (style === "full") {
    drawHeaderPhoto(ctx);
    drawFullHeaderText(ctx);
    ctx.y = contentTop();
    return;
  }
  drawSlimHeaderText(ctx);
  ctx.y = A4.height - SLIM_BAND_HEIGHT - 28;
}
