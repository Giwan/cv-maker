import type { Ctx, SectionTitleOptions } from "../types/pdf.ts";
import { drawSpecs } from "./draw.ts";
import {
  bulletDot,
  entryTitleText,
  sectionTitleBlock,
} from "./section-specs.ts";
import { drawRightAligned, drawWrapped } from "./text-draw.ts";

const BULLET_TEXT_INDENT = 12;

const ENTRY_HEADING_GAP = 14;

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
  const block = sectionTitleBlock(
    { title, x, width, y: ctx.y, ruleColor: options.ruleColor },
    ctx.theme,
  );
  drawSpecs(ctx.page, ctx.fonts, block.specs);
  ctx.y = block.nextY;
}

export function drawBullet(
  ctx: Ctx,
  value: string,
  x: number,
  width: number,
): void {
  drawSpecs(ctx.page, ctx.fonts, [bulletDot({ x, y: ctx.y }, ctx.theme)]);
  drawWrapped(ctx, value, x + BULLET_TEXT_INDENT, width - BULLET_TEXT_INDENT);
}

export function drawEntryHeading(
  ctx: Ctx,
  title: string,
  period: string,
  x: number,
  width: number,
): void {
  drawSpecs(ctx.page, ctx.fonts, [
    entryTitleText({ title, x, y: ctx.y }, ctx.theme),
  ]);
  drawRightAligned(ctx, period, x, width);
  ctx.y -= ENTRY_HEADING_GAP;
}
