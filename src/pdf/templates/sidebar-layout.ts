import { HEADER_STYLE } from "../../constants/pdf.ts";
import type { Ctx } from "../../types/pdf.ts";
import { drawPageChrome } from "../header.ts";
import { contentTop } from "../layout.ts";
import { drawLeftColumn } from "../leftColumn.ts";
import { drawRightColumn } from "../rightColumn.ts";

export function renderSidebarLayout(ctx: Ctx): void {
  const firstPage = ctx.page;
  ctx.y = drawPageChrome(ctx, HEADER_STYLE.full);
  drawLeftColumn(ctx);
  ctx.page = firstPage;
  ctx.y = contentTop(ctx.theme);
  drawRightColumn(ctx);
}
