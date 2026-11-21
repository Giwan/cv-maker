/**
 * Paginering: voegt een pagina toe zodra de cursor onderaan dreigt te komen.
 */

import type { Ctx } from "../types/pdf.ts";
import { drawPageChrome } from "./header.ts";
import { BOTTOM_MARGIN } from "./layout.ts";
import { A4 } from "./theme.ts";

/** Voegt een pagina toe als `needed` punten niet meer passen. */
export function ensureSpace(ctx: Ctx, needed: number): void {
  if (ctx.y - needed >= BOTTOM_MARGIN) return;
  ctx.page = ctx.doc.addPage([A4.width, A4.height]);
  drawPageChrome(ctx, "slim");
}
