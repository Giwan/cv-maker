import type { Ctx, SectionTitleOptions } from "../types/pdf.ts";
import { INK, LINE, NAVY } from "./theme.ts";
import { drawRightAligned, drawWrapped } from "./text.ts";

export function hasNext(index: number, count: number): boolean {
  return index < count - 1;
}

export function gapToNext(
  ctx: Ctx,
  index: number,
  count: number,
  gap: number,
): void {
  if (hasNext(index, count)) ctx.y -= gap;
}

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
  ctx.y -= 11;
  ctx.page.drawLine({
    start: { x, y: ctx.y },
    end: { x: x + width, y: ctx.y },
    thickness: 0.7,
    color: options.ruleColor ?? LINE,
  });
  ctx.y -= 15;
}

export function drawBullet(
  ctx: Ctx,
  value: string,
  x: number,
  width: number,
): void {
  ctx.page.drawCircle({ x: x + 4, y: ctx.y + 2.5, size: 1.6, color: NAVY });
  drawWrapped(ctx, value, x + 12, width - 12, { size: 9 });
}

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
  ctx.y -= 14;
}
