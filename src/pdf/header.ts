import { isPresent } from "../guards.ts";
import type { Ctx, DrawSpec, HeaderStyle } from "../types/pdf.ts";
import { drawSpecs } from "./draw.ts";
import {
  bandHeightFor,
  bandSpec,
  fullHeaderTexts,
  pageChromeContentTop,
  sidebarSpec,
  slimHeaderText,
} from "./header-specs.ts";
import { isFullHeader } from "./header-style.ts";
import { PHOTO_RING_WIDTH, photoBox } from "./layout.ts";
import { drawRoundPhoto } from "./photo.ts";
import { text } from "./text.ts";

function backgroundSpecs(ctx: Ctx, style: HeaderStyle): DrawSpec[] {
  const bandHeight = bandHeightFor(style, ctx.theme);
  return [sidebarSpec(ctx.theme, bandHeight), bandSpec(ctx.theme, bandHeight)];
}

function headerTextSpecs(ctx: Ctx, style: HeaderStyle): DrawSpec[] {
  return isFullHeader(style)
    ? fullHeaderTexts(ctx.name, text(ctx.resume.basics.label), ctx.theme)
    : [slimHeaderText(ctx.name, ctx.theme)];
}

function drawHeaderPhoto(ctx: Ctx, style: HeaderStyle): void {
  if (!isFullHeader(style) || !isPresent(ctx.photo)) return;
  drawRoundPhoto(ctx.page, ctx.photo, photoBox(ctx.theme), {
    ringWidth: PHOTO_RING_WIDTH,
  });
}

export function drawPageChrome(ctx: Ctx, style: HeaderStyle): number {
  drawSpecs(ctx.page, ctx.fonts, backgroundSpecs(ctx, style));
  drawHeaderPhoto(ctx, style);
  drawSpecs(ctx.page, ctx.fonts, headerTextSpecs(ctx, style));
  return pageChromeContentTop(style, ctx.theme);
}
