import { HEADER_STYLE } from "../constants/pdf.ts";
import type { Ctx } from "../types/pdf.ts";
import { drawPageChrome } from "./header.ts";
import { BOTTOM_MARGIN } from "./layout.ts";
import { A4 } from "./theme.ts";

export function ensureSpace(ctx: Ctx, needed: number): void {
  if (ctx.y - needed >= BOTTOM_MARGIN) return;
  ctx.page = ctx.doc.addPage([A4.width, A4.height]);
  drawPageChrome(ctx, HEADER_STYLE.slim);
}
