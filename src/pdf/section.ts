/**
 * Sectiekoppen, opsommingstekens en de kopregel van een werk- of
 * opleidingsregel.
 */

import type { Ctx, SectionTitleOptions } from "../types/pdf.ts";
import { INK, LINE, NAVY } from "./theme.ts";
import { drawRightAligned, drawWrapped } from "./text.ts";

/** Kop in kapitalen met een dunne lijn eronder. */
export function drawSectionTitle(
  ctx: Ctx,
  title: string,
  x: number,
  width: number,
  options: SectionTitleOptions = {},
): void {
  ctx.page.drawText(title.toUpperCase(), {
    x,
    y: ctx.y,
    size: 8.5,
    font: ctx.fonts.bold,
    color: NAVY,
  });
  ctx.y -= 8;
  ctx.page.drawLine({
    start: { x, y: ctx.y },
    end: { x: x + width, y: ctx.y },
    thickness: 0.7,
    color: options.ruleColor ?? LINE,
  });
  ctx.y -= 14;
}

/** Opsommingsteken met tekst die over de volle breedte mag afbreken. */
export function drawBullet(
  ctx: Ctx,
  value: string,
  x: number,
  width: number,
): void {
  ctx.page.drawCircle({ x: x + 4, y: ctx.y + 2.5, size: 1.6, color: NAVY });
  drawWrapped(ctx, value, x + 12, width - 12, { size: 9 });
}

/** Kop van een werk- of opleidingsregel: titel links, periode rechts. */
export function drawEntryHeading(
  ctx: Ctx,
  title: string,
  period: string,
  x: number,
  width: number,
): void {
  ctx.page.drawText(title, {
    x,
    y: ctx.y,
    size: 10,
    font: ctx.fonts.bold,
    color: INK,
  });
  drawRightAligned(ctx, period, x, width);
  ctx.y -= 13;
}
