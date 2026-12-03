import { PDFDocument } from "pdf-lib";
import { systemClock } from "./clock.ts";
import { HEADER_STYLE } from "./constants/pdf.ts";
import type { Clock } from "./types/clock.ts";
import type { Ctx, PdfResult, PhotoInput } from "./types/pdf.ts";
import type { Resume } from "./types/resume.ts";
import type { ConceptFile } from "./types/session.ts";
import { embedCvData } from "./pdf/data.ts";
import { embedFonts, embedPhoto } from "./pdf/fonts.ts";
import { drawPageChrome } from "./pdf/header.ts";
import { contentTop } from "./pdf/layout.ts";
import { drawLeftColumn } from "./pdf/leftColumn.ts";
import { drawRightColumn } from "./pdf/rightColumn.ts";
import { A4 } from "./pdf/theme.ts";
import { text } from "./pdf/text.ts";

async function createContext(
  resume: Resume,
  photo?: PhotoInput,
): Promise<Ctx> {
  const doc = await PDFDocument.create();
  const fonts = await embedFonts(doc);
  const image = await embedPhoto(doc, photo);
  const page = doc.addPage([A4.width, A4.height]);
  return {
    doc,
    fonts,
    page,
    y: contentTop(),
    resume,
    photo: image,
    name: text(resume.basics.name) || "CV",
  };
}

function drawColumns(ctx: Ctx, firstPage: Ctx["page"]): void {
  drawPageChrome(ctx, HEADER_STYLE.full);
  drawLeftColumn(ctx);
  ctx.page = firstPage;
  ctx.y = contentTop();
  drawRightColumn(ctx);
}

function setDocumentInfo(doc: Ctx["doc"], name: string): void {
  doc.setTitle(`CV - ${name}`);
  doc.setAuthor(name);
  doc.setCreator("CV-Maker");
}

export async function renderPdf(
  resume: Resume,
  photo?: PhotoInput,
  concept?: ConceptFile,
  clock: Clock = systemClock,
): Promise<PdfResult> {
  const ctx = await createContext(resume, photo);
  drawColumns(ctx, ctx.page);
  setDocumentInfo(ctx.doc, ctx.name);
  if (concept) await embedCvData(ctx.doc, concept, photo, clock);
  const bytes = await ctx.doc.save();
  return { bytes, pageCount: ctx.doc.getPageCount() };
}
