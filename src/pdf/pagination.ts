import { HEADER_STYLE } from "../constants/pdf.ts";
import type { Ctx } from "../types/pdf.ts";
import { drawPageChrome } from "./header.ts";
import { BOTTOM_MARGIN } from "./layout.ts";
import { A4 } from "./theme.ts";

function fitsOnPage(ctx: Ctx, needed: number): boolean {
  return ctx.y - needed >= BOTTOM_MARGIN;
}

export function ensureSpace(ctx: Ctx, needed: number): void {
  if (fitsOnPage(ctx, needed)) return;
  ctx.page = ctx.doc.addPage([A4.width, A4.height]);
  ctx.y = drawPageChrome(ctx, HEADER_STYLE.slim);
}
