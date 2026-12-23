import { isEmpty } from "../guards.ts";
import type { Ctx, WrapOptions } from "../types/pdf.ts";
import { drawSpecs } from "./draw.ts";
import { rightAlignedText, wrappedTextBlock } from "./text-specs.ts";

export function drawWrapped(
  ctx: Ctx,
  value: string,
  x: number,
  maxWidth: number,
  options: WrapOptions = {},
): void {
  const block = wrappedTextBlock(
    { ...options, value, x, y: ctx.y, maxWidth },
    ctx.fonts,
    ctx.theme,
  );
  drawSpecs(ctx.page, ctx.fonts, block.specs);
  ctx.y = block.nextY;
}

export function drawRightAligned(
  ctx: Ctx,
  value: string,
  x: number,
  width: number,
): void {
  if (isEmpty(value)) return;
  const spec = rightAlignedText(
    { value, x, width, y: ctx.y },
    ctx.fonts,
    ctx.theme,
  );
  drawSpecs(ctx.page, ctx.fonts, [spec]);
}
