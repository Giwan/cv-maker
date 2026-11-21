/**
 * PDF-renderer: zet een CV om naar een A4-document.
 *
 * Dit bestand is alleen de ingang. De opbouw staat in `src/pdf/`:
 * `layout.ts` (maten), `theme.ts` (kleuren), `header.ts` (band en zijbalk),
 * `leftColumn.ts` en `rightColumn.ts` (de inhoud) en `pagination.ts`.
 */

import { PDFDocument } from "pdf-lib";
import type { Ctx, PdfResult, PhotoInput } from "./types/pdf.ts";
import type { Resume } from "./types/resume.ts";
import { embedFonts, embedPhoto } from "./pdf/fonts.ts";
import { drawPageChrome } from "./pdf/header.ts";
import { contentTop } from "./pdf/layout.ts";
import { drawLeftColumn } from "./pdf/leftColumn.ts";
import { drawRightColumn } from "./pdf/rightColumn.ts";
import { A4 } from "./pdf/theme.ts";
import { text } from "./pdf/text.ts";

export async function renderPdf(
  resume: Resume,
  photo?: PhotoInput,
): Promise<PdfResult> {
  const doc = await PDFDocument.create();
  const fonts = await embedFonts(doc);
  const image = await embedPhoto(doc, photo);

  const page = doc.addPage([A4.width, A4.height]);
  const ctx: Ctx = {
    doc,
    fonts,
    page,
    y: contentTop(),
    resume,
    photo: image,
    name: text(resume.basics.name) || "CV",
  };

  drawPageChrome(ctx, "full");
  // De kolommen hebben elk hun eigen cursor: de linkerkolom mag de
  // rechterkolom niet naar beneden duwen.
  drawLeftColumn(ctx);
  ctx.page = page;
  ctx.y = contentTop();
  drawRightColumn(ctx);

  doc.setTitle(`CV - ${ctx.name}`);
  doc.setAuthor(ctx.name);
  doc.setCreator("CV-maker");
  const bytes = await doc.save();
  return { bytes, pageCount: doc.getPageCount() };
}
